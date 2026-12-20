// Spatial join of the v78 OSM footprint stream and CSTB BDNB 2026-02.b.
// Run via escale_heights.py, which verifies the immutable inputs and packages
// the result. All areas and intersections use the original Lambert 93 rings.
#include <algorithm>
#include <array>
#include <charconv>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <unordered_set>
#include <unordered_map>
#include <vector>

#if __has_include(<geos_c.h>)
#include <geos_c.h>
#else
// The runtime-only GEOS distribution provides the stable C ABI, but not
// the development headers. The same calls are used for both distributions.
extern "C" {
struct GEOSContextHandle_HS;
struct GEOSGeom_t;
struct GEOSCoordSeq_t;
constexpr int GEOS_POLYGON=3;
struct GEOSWKTReader_t;
using GEOSContextHandle_t=GEOSContextHandle_HS*;
using GEOSGeometry=GEOSGeom_t;
using GEOSCoordSequence=GEOSCoordSeq_t;
using GEOSWKTReader=GEOSWKTReader_t;
GEOSContextHandle_t GEOS_init_r();
void GEOS_finish_r(GEOSContextHandle_t);
GEOSWKTReader* GEOSWKTReader_create_r(GEOSContextHandle_t);
void GEOSWKTReader_destroy_r(GEOSContextHandle_t,GEOSWKTReader*);
GEOSGeometry* GEOSWKTReader_read_r(GEOSContextHandle_t,GEOSWKTReader*,const char*);
GEOSCoordSequence* GEOSCoordSeq_copyFromBuffer_r(GEOSContextHandle_t,const double*,unsigned,int,int);
GEOSGeometry* GEOSGeom_createLinearRing_r(GEOSContextHandle_t,GEOSCoordSequence*);
GEOSGeometry* GEOSGeom_createPolygon_r(GEOSContextHandle_t,GEOSGeometry*,GEOSGeometry**,unsigned);
int GEOSGeom_getExtent_r(GEOSContextHandle_t,const GEOSGeometry*,double*,double*,double*,double*);
int GEOSArea_r(GEOSContextHandle_t,const GEOSGeometry*,double*);
char GEOSisValid_r(GEOSContextHandle_t,const GEOSGeometry*);
GEOSGeometry* GEOSUnion_r(GEOSContextHandle_t,const GEOSGeometry*,const GEOSGeometry*);
int GEOSGeomTypeId_r(GEOSContextHandle_t,const GEOSGeometry*);
GEOSGeometry* GEOSIntersection_r(GEOSContextHandle_t,const GEOSGeometry*,const GEOSGeometry*);
void GEOSGeom_destroy_r(GEOSContextHandle_t,GEOSGeometry*);
const char* GEOSversion();
}
#endif

namespace {
constexpr int columns=1376, rows=1080;
constexpr double west=840000, north=6300000;
constexpr double threshold=.80, partitionThreshold=.90;
struct Bounds {
    double left,bottom,right,top;
    static int col(double x){return std::clamp(int((x-west)/64),0,columns-1);}
    static int row(double y){return std::clamp(int((north-y)/64),0,rows-1);}
};
struct Footprint {
    Bounds box;
    size_t start;
    int bx,bz,tag;
    double area;
};
struct Construction {
    std::string wkt;
    int dm;
    std::vector<unsigned> candidates;
    unsigned method;
    bool conflict=false;
    // A single BDTOPO building may be split along shared walls in OSM.
    // Count all alternative owners before assigning any fragments.
    std::vector<unsigned> parts;
    bool complete=false;
};
struct Index {
    std::vector<std::vector<unsigned>> cells{size_t(rows*columns)};
    std::vector<Footprint> items;
    std::vector<unsigned char> data;
    unsigned short u16(size_t p) const{return data[p]+256u*data[p+1];}
    int i16(size_t p) const{return int16_t(u16(p));}

    explicit Index(const char* path){
        std::ifstream file(path,std::ios::binary|std::ios::ate);
        if(!file||file.tellg()!=47887740)throw std::runtime_error("Invalid Rade stream");
        data.resize(file.tellg());
        file.seekg(0);
        if(!file.read(reinterpret_cast<char*>(data.data()),data.size()))throw std::runtime_error("Truncated Rade stream");
        items.reserve(982543);
        for(size_t p=0;p<data.size();){
            if(data.size()-p<6)throw std::runtime_error("Block header");
            const int bx=data[p]*2000,bz=data[p+1]*2000;
            const size_t end=p+6+u16(p+2)+65536ull*u16(p+4);
            if(end>data.size())throw std::runtime_error("Block length");
            p+=6;
            while(p<end){
                if(end-p<8)throw std::runtime_error("Building header");
                const unsigned n=data[p+6],bytes=8+n*4+data[p+7]*3;
                if(n<3||bytes>end-p)throw std::runtime_error("Footprint length");
                int x0=32768,x1=-32768,z0=32768,z1=-32768;
                int64_t area=0,px=i16(p+4+4*n),pz=i16(p+6+4*n);
                for(size_t k=p+8;k<p+8+4*n;k+=4){
                    int x=i16(k),z=i16(k+2);
                    x0=std::min(x0,x);x1=std::max(x1,x);z0=std::min(z0,z);z1=std::max(z1,z);
                    area+=px*z-pz*x;px=x;pz=z;
                }
                Bounds b{west+bx+x0/10.,north-bz-z1/10.,west+bx+x1/10.,north-bz-z0/10.};
                for(int r=b.row(b.top);r<=b.row(b.bottom);r++)
                    for(int c=b.col(b.left);c<=b.col(b.right);c++)
                        cells[r*columns+c].push_back(items.size());
                items.push_back({b,p,bx,bz,i16(p+4),std::abs(area)/200.});
                p+=bytes;
            }
        }
        if(items.size()!=982543)throw std::runtime_error("Building count");
    }
    GEOSGeometry* polygon(GEOSContextHandle_t g,const Footprint& a) const{
        const unsigned n=data[a.start+6];
        double points[512];
        for(unsigned j=0;j<n;j++){
            const size_t k=a.start+8+j*4;
            points[j*2]=west+a.bx+i16(k)/10.;
            points[j*2+1]=north-a.bz-i16(k+2)/10.;
        }
        points[2*n]=points[0];points[2*n+1]=points[1];
        auto seq=GEOSCoordSeq_copyFromBuffer_r(g,points,n+1,0,0);
        return GEOSGeom_createPolygon_r(g,GEOSGeom_createLinearRing_r(g,seq),nullptr,0);
    }
};
// Only accept one connected polygon with the very same area as its
// constituent parts. A point contact, a gap or an overlap rejects the set.
bool joined(GEOSContextHandle_t g,const Index& index,const std::vector<unsigned>& parts){
    GEOSGeometry* whole=nullptr;
    double sum=0;
    for(unsigned j:parts){
        const auto& a=index.items[j];
        sum+=a.area;
        auto piece=index.polygon(g,a);
        if(!piece){if(whole)GEOSGeom_destroy_r(g,whole);return false;}
        if(!whole){whole=piece;continue;}
        auto next=GEOSUnion_r(g,whole,piece);
        GEOSGeom_destroy_r(g,piece);
        GEOSGeom_destroy_r(g,whole);
        if(!next)return false;
        whole=next;
    }
    double area=0;
    const bool valid=whole&&GEOSGeomTypeId_r(g,whole)==GEOS_POLYGON&&GEOSisValid_r(g,whole)==1&&
        GEOSArea_r(g,whole,&area)&&std::abs(area-sum)<1e-6;
    if(whole)GEOSGeom_destroy_r(g,whole);
    return valid;
}

using Field=std::string_view;
Field field(Field& s){
    auto n=s.find(';');
    auto v=s.substr(0,n);
    s.remove_prefix(n==Field::npos?s.size():n+1);
    if(v.size()>1&&v.front()=='"'&&v.back()=='"')v=v.substr(1,v.size()-2);
    return v;
}

int run(int argc,char** argv){
    if(argc!=7&&argc!=8)throw std::runtime_error("Expected buildings.raw codes output.raw 13.csv 83.csv 84.csv [protected.raw]");
    const bool ign=argc==8;
    const Index index(argv[1]);
    std::unordered_set<std::string> places;
    std::unordered_map<std::string,size_t> ids;
    // The second pass still considers every neighbour, including buildings
    // already resolved in the first. They cannot acquire a second height.
    std::vector<unsigned char> reserved(index.items.size()*2);
    if(ign){
        std::ifstream prior(argv[7],std::ios::binary);
        if(!prior.read(reinterpret_cast<char*>(reserved.data()),reserved.size())||prior.peek()!=EOF)
            throw std::runtime_error("Invalid protected segment");
    }
    const auto resolved=[&](unsigned j){
        return index.items[j].tag>0||reserved[2*j]||reserved[2*j+1];
    };
    std::ifstream codes(argv[2]);
    for(std::string code;codes>>code;)places.insert(code);
    if(places.size()!=92)throw std::runtime_error("Expected 92 municipalities");
    std::vector<Construction> sources;
    sources.reserve(860000);ids.reserve(860000);
    size_t regional=0,excluded=0,duplicates=0,conflicts=0;
    for(int f=4;f<7;f++){ // Three departmental tables. argv[7] is the optional protected segment.
        std::ifstream input(argv[f]);
        std::string line;
        auto header=ign?"WKT;ID;HAUTEUR;ETAT;ACQU_ALTI;PREC_ALTI":"WKT;batiment_construction_id;";
        if(!std::getline(input,line)||line.find(header)!=0)
            throw std::runtime_error("Missing or unexpected geometry table");
        while(std::getline(input,line)){
            if(!line.empty()&&line.back()=='\r')line.pop_back();
            Field s=line,wkt=field(s),id=field(s);
            Field value;
            unsigned method=0;
            if(ign){
                regional++;
                value=field(s);
                auto state=field(s),type=field(s);
                if(state!="En service"||type=="Pas de Z"||value.empty()){excluded++;continue;}
                if(type=="Corrélation")method=1;
                if(type=="Photogrammétrie")method=2;
                if(type.find("Interpolation")==0)method=3;
                if(type=="BDTopo")method=4;
            }else{
                field(s);field(s);field(s);
                std::string code(field(s));
                if(code>="13201"&&code<="13216")code="13055";
                if(!places.count(code))continue;
                regional++;
                field(s);value=field(s);field(s);
                if(field(s)!="0"||field(s)!="0"||value.empty()){excluded++;continue;}
            }
            double metres=0;
            auto read=std::from_chars(value.data(),value.data()+value.size(),metres);
            if(read.ec!=std::errc{}||read.ptr!=value.data()+value.size()||!std::isfinite(metres)||
               metres<.05||metres>6553.5){excluded++;continue;}
            if(id.empty())throw std::runtime_error("Missing source ID");
            const int dm=int(std::lround(10*metres));
            const auto [it,unique]=ids.emplace(id,sources.size());
            bool conflict=false;
            if(!unique){
                if(!ign)throw std::runtime_error("Duplicate CSTB ID");
                auto& first=sources[it->second];
                // An IGN object can be published in two neighbouring extracts.
                if(wkt==first.wkt&&dm==first.dm){duplicates++;continue;}
                first.conflict=conflict=true;
                conflicts++;
            }
            sources.push_back({std::string(wkt),dm,{},method,conflict,{},false});
        }
        std::cerr<<argv[f]<<" retained "<<sources.size()<<" cumulative\n";
    }
    ids.clear();
    long invalid=0,errors=0,overlays=0,partOverlays=0;
    // Workers never modify the OSM grid. A second, serial pass will reject
    // competing candidates on BOTH sides, independent of scheduling.
    #pragma omp parallel reduction(+:invalid,errors,overlays,partOverlays)
    {
        auto g=GEOS_init_r();
        auto reader=GEOSWKTReader_create_r(g);
        std::vector<unsigned> plausible;
        #pragma omp for schedule(dynamic,256)
        for(size_t k=0;k<sources.size();k++){
            if(k%100000==0)std::fprintf(stderr,"Intersection %zu / %zu\n",k,sources.size());
            auto& src=sources[k];
            auto b=GEOSWKTReader_read_r(g,reader,src.wkt.c_str());
            double area=0;
            Bounds y;
            if(!b||GEOSisValid_r(g,b)!=1||!GEOSArea_r(g,b,&area)||!(area>0)||
               !GEOSGeom_getExtent_r(g,b,&y.left,&y.bottom,&y.right,&y.top)){
                invalid++;if(b)GEOSGeom_destroy_r(g,b);continue;
            }
            const int left=y.col(y.left),top=y.row(y.top);
            plausible.clear();
            bool active=!ign;
            for(int r=top;r<=y.row(y.bottom);r++)for(int c=left;c<=y.col(y.right);c++){
                for(unsigned j:index.cells[r*columns+c]){
                    const auto& a=index.items[j];
                    const auto& x=a.box;
                    // Test only the first shared cell. Area of overlapping
                    // bounds is a conservative upper bound on the intersection.
                    if(c!=std::max(left,x.col(x.left))||r!=std::max(top,x.row(x.top)))continue;
                    // The IGN pass also searches for fragments of a larger
                    // source. The direct match still tests both areas below.
                    const double required=threshold*(ign?a.area:std::max(area,a.area));
                    if(std::min(area,a.area)+1e-7<required)continue;
                    double w=std::min(x.right,y.right)-std::max(x.left,y.left);
                    double h=std::min(x.top,y.top)-std::max(x.bottom,y.bottom);
                    if(w<=0||h<=0||w*h+1e-7<required)continue;
                    plausible.push_back(j);
                    if(!resolved(j))active=true;
                }
            }
            bool strong=true;
            double covered=0;
            if(active)for(unsigned j:plausible){
                const auto& a=index.items[j];
                const double required=threshold*std::max(area,a.area);
                auto p=index.polygon(g,a);
                if(!p||GEOSisValid_r(g,p)!=1){errors++;if(p)GEOSGeom_destroy_r(g,p);continue;}
                auto overlap=GEOSIntersection_r(g,p,b);
                double shared=0;
                const bool direct=std::min(area,a.area)+1e-7>=required;
                if(direct)overlays++;else partOverlays++;
                if(!overlap||!GEOSArea_r(g,overlap,&shared)||!std::isfinite(shared))errors++;
                else {
                    if(shared>=required)src.candidates.push_back(j);
                    if(ign&&shared>=threshold*a.area){
                        src.parts.push_back(j);
                        covered+=shared;
                        if(shared<partitionThreshold*a.area||a.tag!=0||resolved(j))strong=false;
                    }
                }
                if(overlap)GEOSGeom_destroy_r(g,overlap);
                GEOSGeom_destroy_r(g,p);
            }
            // Every included fragment and the IGN parent must be at
            // least 90% covered. Sum is exact only for disjoint interiors.
            if(strong&&src.parts.size()>=2&&src.parts.size()<=16&&
               src.candidates.empty()&&!src.conflict&&covered>=partitionThreshold*area)
                src.complete=joined(g,index,src.parts);
            GEOSGeom_destroy_r(g,b);
        }
        GEOSWKTReader_destroy_r(g,reader);
        GEOS_finish_r(g);
    }
    if(errors)throw std::runtime_error("Invalid OSM ring or failed overlay");
    std::vector<unsigned> degree(index.items.size()),values(index.items.size());
    size_t multipleSources=0,multipleWays=0,pairs=0,explicitOSM=0,levels=0,estimated=0;
    for(const auto& src:sources){
        if(src.candidates.size()>1)multipleWays++;
        for(unsigned j:src.candidates){degree[j]++;pairs++;}
    }
    unsigned methods[5]={};
    for(const auto& src:sources)if(src.candidates.size()==1&&!src.conflict){
        const unsigned j=src.candidates.front();
        if(degree[j]!=1||resolved(j))continue;
        methods[src.method]++;
        values[j]=src.dm;
        if(index.items[j].tag<0)levels++;else estimated++;
    }
    size_t groups=0,fragments=0;
    if(ign){
        std::vector<unsigned> owners(values.size());
        for(const auto& src:sources)for(unsigned j:src.parts)owners[j]++;
        for(const auto& src:sources)if(src.complete){
            bool unique=true;
            for(unsigned j:src.parts)if(owners[j]!=1||degree[j]||values[j])unique=false;
            if(!unique)continue;
            groups++;
            for(unsigned j:src.parts){
                values[j]=src.dm;
                methods[src.method]++;
                fragments++;
                estimated++;
            }
        }
    }
    std::ofstream out(argv[3],std::ios::binary);
    for(size_t j=0;j<values.size();j++){
        explicitOSM+=index.items[j].tag>0;
        multipleSources+=degree[j]>1;
        out.put(char(values[j]&255));
        out.put(char(values[j]>>8));
    }
    out.close();
    if(!out)throw std::runtime_error("Failed to write height stream");
    if(ign){
        std::cout<<R"({"ignDuplicateRows":)"<<duplicates<<R"(,"ignConflictRows":)"<<conflicts
                 <<R"(,"ignOther":)"<<methods[0]<<R"(,"ignCorrelation":)"<<methods[1]
                 <<R"(,"ignPhotogrammetry":)"<<methods[2]<<R"(,"ignInterpolation":)"<<methods[3]
                 <<R"(,"ignPartitions":)"<<groups<<R"(,"ignFragments":)"<<fragments
                 <<R"(,"ignPartOverlays":)"<<partOverlays
                 <<R"(,"ignBDTopo":)"<<methods[4]<<",";
    }else std::cout<<"{";
    std::cout<<"\"buildings\":"<<values.size()<<",\"matched\":"<<levels+estimated
             <<",\"matchedLevels\":"<<levels<<",\"matchedEstimated\":"<<estimated
             <<",\"explicitOSM\":"<<explicitOSM<<",\"sourceRows\":"<<regional
             <<",\"excludedRows\":"<<excluded<<",\"invalidGeometry\":"<<invalid
             <<",\"overlays\":"<<overlays<<",\"eligiblePairs\":"<<pairs
             <<",\"ambiguousOSM\":"<<multipleSources<<(ign?R"(,"ambiguousIGN":)":R"(,"ambiguousBDNB":)")<<multipleWays
             <<",\"geos\":\""<<GEOSversion()<<"\"}\n";
    return 0;
}
} // namespace

int main(int argc,char** argv){
    try{return run(argc,argv);}
    catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
