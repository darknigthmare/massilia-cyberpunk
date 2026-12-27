"""Marseille mesurée (v0.79, lot 25) — fabrique les données du jeu à partir du cache de `v79_marseille_fetch.py`.

- Hauteurs : pour chaque emprise OSM, altitude du sol, de l'égout et du faîte lues dans le LiDAR HD (NGF-IGN69).
- Toits : pans plans ajustés sur la surface LiDAR à l'intérieur de l'emprise, ressauts verticaux, cheminées ôtées ; les murs restent ceux de l'emprise OSM.
- Arbres : sommets de la canopée LiDAR hors bâtiments, retenus si le proche infrarouge confirme la végétation.
- Photo : BD ORTHO, ombres portées atténuées avec le même LiDAR.
Rien n'est inventé là où la mesure manque : le bâtiment garde alors l'estimation du jeu, comptée dans le rapport.

Usage : python v79_marseille_build.py --cache DOSSIER --output game/art/marseille [--cells V52-MC-33 …]
Dépendances : numpy, scipy, shapely ≥ 2.1, rasterio, mapbox_earcut, pillow (hors du jeu).
"""
import argparse,collections,gzip,hashlib,io,json,struct,sys,time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import rasterio
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from affine import Affine
from rasterio.features import shapes
import mapbox_earcut as earcut
import shapely,shapely.geometry
sys.path.insert(0,str(Path(__file__).parent))
from v79_marseille_fetch import CELL,MARGIN,bounds,cell_id
GAME=Path(__file__).resolve().parents[1];VECTORS=GAME/'data/v69/world/tiles';RES=.5;MAGIC=b'SM79'

def raster(cache,i,k):
    a=np.array(Image.open(cache/f'{i}.{k}.tif'),dtype=np.float32);a[(a<-60)|(a>2000)]=np.nan;return a
class Mosaic:
    """LiDAR sur l'emprise d'une cellule et de ses voisines présentes."""
    def __init__(s,cache,gx,gy,around=1):
        s.b=bounds(gx-around,gy+around)[:2]+bounds(gx+around,gy-around)[2:];n=int(round((2*around+1)*CELL/RES));s.n=n
        s.mns=np.full((n,n),np.nan,np.float32);s.mnt=s.mns.copy();m=int(MARGIN/RES);c=int(CELL/RES)
        for y in range(-around,around+1):
            for x in range(-around,around+1):
                i=cell_id(gx+x,gy+y)
                if (cache/f'{i}.mns.tif').exists():
                    r,q=(y+around)*c,(x+around)*c
                    for k in ('mns','mnt'):getattr(s,k)[r:r+c,q:q+c]=raster(cache,i,k)[m:m+c,m:m+c]
        s.flat=nd.median_filter(np.nan_to_num(s.mns,nan=-50),3)
    def px(s,e,n):return (np.asarray(e)-s.b[0])/RES-.5,(s.b[3]-np.asarray(n))/RES-.5
    def at(s,a,e,n):
        x,y=s.px(e,n);return nd.map_coordinates(a,[np.clip(y,0,s.n-1),np.clip(x,0,s.n-1)],order=1)
    def mask(s,poly,pad=6):
        b=poly.bounds;x0,y0=s.px(b[0],b[3]);x1,y1=s.px(b[2],b[1]);x0=max(0,int(x0)-pad);y0=max(0,int(y0)-pad);x1=min(s.n,int(x1)+pad+2);y1=min(s.n,int(y1)+pad+2)
        if x1-x0<2 or y1-y0<2:return None
        im=Image.new('L',((x1-x0)*2,(y1-y0)*2));d=ImageDraw.Draw(im)
        for g in getattr(poly,'geoms',[poly]):
            for k,r in enumerate([g.exterior,*g.interiors]):
                c=np.array(r.coords);u,v=s.px(c[:,0],c[:,1]);d.polygon([((a-x0+.5)*2-.5,(q-y0+.5)*2-.5) for a,q in zip(u,v)],fill=0 if k else 255)
        a=np.array(im).reshape(y1-y0,2,x1-x0,2).mean((1,3))>127;return (slice(y0,y1),slice(x0,x1)),a

FLAT=lambda p:{str(p.get(k,'')).strip() for k in ('layer','min_height','building:min_level')}<={'','0','no','false'}
def declared(p):
    """Une hauteur, une partie ou un niveau déclarés par OSM restent prioritaires dans le jeu."""
    return bool(str(p.get('height') or '').strip()) or str(p.get('building:part','')).lower() not in ('','no','0','false') or p.get('building')=='roof' or not FLAT(p)
EXTRA=[None]  # dossier de tuiles importées par tools/metropole/import_tiles.py, hors du centre
def vector(i):
    f=VECTORS/f'{i}.vector.json.gz';return f if f.exists() or not EXTRA[0] else EXTRA[0]/f'{i}.json.gz'
def record(i):return json.loads(gzip.open(vector(i)).read())
def pieces(rec):
    for f in rec['featureCollection']['features']:
        p=f['properties']
        if p.get('soma:layer')=='buildings' and p.get('soma:mesh53'):
            for m in p['soma:mesh53']:yield p.get('canonical_id') or f['id'],p,m

def measure(M,poly):
    """Altitudes d'un bâtiment entier : sol au pied, égout, faîte, et part de l'emprise réellement élevée."""
    r=M.mask(poly)
    if r is None:return None
    w,a=r
    if a.sum()<12:return None
    s,g=M.flat[w],M.mnt[w];core=nd.binary_erosion(a,iterations=1);deep=nd.binary_erosion(a,iterations=4);edge=core&~deep;out=nd.binary_dilation(a,iterations=3)&~a
    if edge.sum()<8:edge=core if core.sum()>=6 else a
    if not np.isfinite(g[out]).sum() or (s[edge]<-40).mean()>.2:return None
    ground=float(np.nanpercentile(g[out],75));rise=s-ground;up=float((rise[core if core.any() else a]>1.8).mean())
    hi=s[edge][s[edge]-ground>1.8]
    if up<.3 or len(hi)<6:return dict(ground=ground,up=up,eave=None,ridge=None)
    return dict(ground=ground,up=up,eave=float(np.percentile(hi,50)),ridge=float(np.percentile(s[a],98)))

def planar(Z,w,r=3,turns=3):
    """Pans plans à arêtes nettes : chaque point suit, parmi neuf fenêtres voisines, le plan qui colle le mieux au LiDAR."""
    h,k=Z.shape;Y,X=np.mgrid[:h,:k].astype(np.float64);W=w.astype(np.float64);box=lambda a:nd.uniform_filter(a,2*r+1,mode='constant');n=box(W);ok=n>.3
    n=np.maximum(n,1e-9);mx,my=box(W*X)/n,box(W*Y)/n;xx,yy,xy=box(W*X*X)/n-mx*mx+.05,box(W*Y*Y)/n-my*my+.05,box(W*X*Y)/n-mx*my;D=np.maximum(xx*yy-xy*xy,1e-6);Z=Z.astype(np.float64)
    for _ in range(turns):
        q=W*Z;mz=box(q)/n;xz,yz=box(q*X)/n-mx*mz,box(q*Y)/n-my*mz;gx,gy=(xz*yy-yz*xy)/D,(yz*xx-xz*xy)/D;slope=[gx.copy(),gy.copy()];res=np.where(ok,np.maximum(box(q*Z)/n-mz*mz-gx*xz-gy*yz,0),1e9);best=np.full(Z.shape,np.inf);out=Z.copy()
        for dy in (0,-r,r):
            for dx in (0,-r,r):
                sh=lambda a,f:nd.shift(a,(-dy,-dx),order=0,mode='constant',cval=f) if dx or dy else a
                e=sh(res,1e9)*(1. if dx or dy else .8);m=e<best;v=sh(mz,0)+sh(gx,0)*(X-sh(mx,0))+sh(gy,0)*(Y-sh(my,0));best=np.where(m,e,best);slope[0]=np.where(m,sh(gx,0),slope[0]);slope[1]=np.where(m,sh(gy,0),slope[1]);out=np.where(m&(e<1e8),v,out)
        Z=out
    return Z.astype(np.float32),slope[0],slope[1]
def regular(raw,w):
    """Toit régularisé : cheminées ôtées, grands pans d'abord ; les petits pans reviennent là où le grand s'écarte du relevé."""
    m=nd.median_filter(raw,5);small=planar(m,w,3,3)[0];large=planar(small,w,6,3)[0];gap=nd.uniform_filter(np.abs(large-m),5);k=nd.binary_opening(gap<.28,iterations=1)
    return planar(np.where(k,large,small),w,2,2)
def regions(raw,w):
    """Étiquette de pan par pixel et plan (pente x, pente y, altitude à l'origine) de chaque pan, en pixels."""
    Z,gx,gy=regular(raw,w);h,k=Z.shape;Y,X=np.mgrid[:h,:k];n=h*k;I=np.arange(n).reshape(h,k);m=nd.median_filter(raw,5);A,B_=[],[]
    for p,q,dx,dy in (((slice(None),slice(0,-1)),(slice(None),slice(1,None)),1,0),((slice(0,-1),slice(None)),(slice(1,None),slice(None)),0,1)):
        near=w[p]&w[q]&(abs(gx[p]-gx[q])<.07)&(abs(gy[p]-gy[q])<.07)&(abs(Z[q]-Z[p]-(gx[p]*dx+gy[p]*dy))<.13);A.append(I[p][near]);B_.append(I[q][near])
    A,B_=np.concatenate(A),np.concatenate(B_);_,lab=connected_components(coo_matrix((np.ones(len(A)),(A,B_)),(n,n)),directed=False);lab=lab.reshape(h,k)
    def settle(lab,least):
        c=np.bincount(lab[w],minlength=lab.max()+1);keep=w&(c[lab]>=least)
        if not keep.any():lab=np.zeros_like(lab);keep=w
        i=nd.distance_transform_edt(~keep,return_distances=False,return_indices=True);return np.unique(lab[i[0],i[1]],return_inverse=True)[1].reshape(h,k)
    def fit(lab):
        c=lab[w];x,y,z=X[w].astype(float),Y[w].astype(float),m[w].astype(float);N=lab.max()+1;g=good[w];v=g+1e-6
        for turn in range(3):
            s=lambda q:np.bincount(c,q*v,N);k0=np.maximum(s(np.ones(len(z))),1e-9);mx,my,mz=s(x)/k0,s(y)/k0,s(z)/k0;xx,yy,xy=s(x*x)/k0-mx*mx+.02,s(y*y)/k0-my*my+.02,s(x*y)/k0-mx*my;xz,yz=s(x*z)/k0-mx*mz,s(y*z)/k0-my*mz;D=np.maximum(xx*yy-xy*xy,1e-6);a,b=(xz*yy-yz*xy)/D,(yz*xx-xz*xy)/D;P=np.stack([a,b,mz-a*mx-b*my],1)
            v=(np.abs(z-(P[c,0]*x+P[c,1]*y+P[c,2]))<.6)*g+1e-6
        return P
    good=np.ones((h,k));lab=settle(lab,28);P=fit(lab)
    # au-delà de 65°, ce n'est pas un pan mais le LiDAR qui glisse d'une tour à son socle : il devient un mur vertical
    for _ in range(3):
        steep=np.hypot(P[:,0],P[:,1])/RES>2.2;keep=w&~steep[lab]&(good>0)
        if not steep.any() or not keep.any():break
        good[steep[lab]]=0;i=nd.distance_transform_edt(~keep,return_distances=False,return_indices=True);lab=np.unique(lab[i[0],i[1]],return_inverse=True)[1].reshape(h,k);P=fit(lab)
    for _ in range(3):
        # deux pans voisins qui prolongent le même plan n'en font qu'un
        pairs=set()
        for p,q in (((slice(None),slice(0,-1)),(slice(None),slice(1,None))),((slice(0,-1),slice(None)),(slice(1,None),slice(None)))):
            d=(lab[p]!=lab[q])&w[p]&w[q];pairs|=set(map(tuple,np.sort(np.stack([lab[p][d],lab[q][d]],1),1).tolist()))
        if not pairs:break
        cx,cy,cn=(np.bincount(lab[w],q,lab.max()+1) for q in (X[w],Y[w],np.ones(int(w.sum()))));cn=np.maximum(cn,1);cx,cy=cx/cn,cy/cn;at=lambda i,x,y:P[i,0]*x+P[i,1]*y+P[i,2]
        J=[(a,b) for a,b in pairs if abs(at(a,cx[b],cy[b])-at(b,cx[b],cy[b]))<.22 and abs(at(a,cx[a],cy[a])-at(b,cx[a],cy[a]))<.22]
        if not J:break
        J=np.array(J);N=len(P);_,g=connected_components(coo_matrix((np.ones(len(J)),(J[:,0],J[:,1])),(N,N)),directed=False);lab=settle(g[lab],28);P=fit(lab)
    return lab,P
def roof(M,poly,lo,hi):
    """Toit en pans plans : triangles, murs verticaux entre pans, et bords extérieurs (couples de sommets, dehors à droite)."""
    r=M.mask(poly,4)
    if r is None:return None
    (wy,wx),a=r;H=np.clip(M.flat[wy,wx],lo,hi);inner=nd.binary_erosion(a,iterations=1)
    if inner.sum()<4:return None
    # près du bord, la valeur la plus proche située à l'intérieur : jamais la rue
    idx=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True);raw=H[idx[0],idx[1]];w=nd.binary_dilation(a,iterations=3);lab,P=regions(raw,w)
    e0,n0=M.b[0]+(wx.start+.5)*RES,M.b[3]-(wy.start+.5)*RES;z=lambda i,q:np.clip(P[i,0]*(q[:,0]-e0)/RES+P[i,1]*(n0-q[:,1])/RES+P[i,2],lo,hi)
    if lab.max()==0:G=[poly];ids=[0]
    else:
        sh=[(shapely.geometry.shape(g),int(v)-1) for g,v in shapes((lab+1).astype(np.int32),transform=Affine(RES,0,e0-RES/2,0,-RES,n0+RES/2))]
        C=shapely.coverage_simplify([g for g,_ in sh],1.3);G,ids=[],[]
        for g,(_,i) in zip(C,sh):
            c=shapely.intersection(g,poly,grid_size=.01)
            for q in shapely.get_parts(c):
                if q.geom_type=='Polygon' and q.area>.05:G.append(q);ids.append(i)
        if not G:return None
    V,T,E,nv=[],[],[],0;sides=[]
    for g,i in zip(G,ids):
        g=shapely.geometry.polygon.orient(g);rings=[np.array(q.coords)[:-1,:2] for q in (g.exterior,*g.interiors)];c=np.concatenate(rings);o=c.min(0);f=earcut.triangulate_float64(c-o,np.cumsum([len(q) for q in rings]).astype(np.uint32)).reshape(-1,3)
        A=c[f];s=(A[:,1,0]-A[:,0,0])*(A[:,2,1]-A[:,0,1])-(A[:,1,1]-A[:,0,1])*(A[:,2,0]-A[:,0,0]);f=np.where((s<0)[:,None],f[:,[0,2,1]],f)[np.abs(s)>1e-4];V.append(np.c_[c,z(i,c)]);T.append(f.astype(np.int64)+nv);nv+=len(c)
        for q in rings:
            b=np.roll(q,-1,0);l=np.hypot(*(b-q).T);k=l>.03;sides.append(np.c_[q[k],b[k],np.full(k.sum(),i)])
    D=np.concatenate(sides);d=D[:,2:4]-D[:,:2];l=np.hypot(*d.T);mid=(D[:,:2]+D[:,2:4])/2+np.c_[d[:,1],-d[:,0]]/l[:,None]*.06;shapely.prepare(poly);inside=shapely.contains_xy(poly,mid[:,0],mid[:,1])
    hit=np.full(len(D),-1)
    for g,i in zip(G,ids):
        b=g.bounds;k=inside&(hit<0)&(mid[:,0]>=b[0])&(mid[:,0]<=b[2])&(mid[:,1]>=b[1])&(mid[:,1]<=b[3])
        if k.any():q=np.nonzero(k)[0];hit[q[shapely.contains_xy(g,mid[q,0],mid[q,1])]]=i
    own=D[:,4].astype(int);wall=(hit>=0)&(hit!=own)
    if wall.any():
        A,B_,o,h=D[wall,:2],D[wall,2:4],own[wall],hit[wall];ta,tb,ba,bb=z(o,A),z(o,B_),z(h,A),z(h,B_);k=np.maximum(ta-ba,tb-bb)>.03;A,B_,ta,tb,ba,bb=(q[k] for q in (A,B_,ta,tb,ba,bb));ba,bb=np.minimum(ba,ta),np.minimum(bb,tb);m=len(A)
        # de l'extérieur : bas a, bas b, haut b, haut a
        V.append(np.stack([np.c_[A,ba],np.c_[B_,bb],np.c_[B_,tb],np.c_[A,ta]],1).reshape(-1,3));q=nv+4*np.arange(m)[:,None];T+= [q+[0,1,2],q+[0,2,3]];nv+=4*m
    k=~inside;A,B_,o=D[k,:2],D[k,2:4],own[k];ring=(nv,len(A));V.append(np.stack([np.c_[A,z(o,A)],np.c_[B_,z(o,B_)]],1).reshape(-1,3));V=np.concatenate(V);T=np.concatenate(T)
    iy,ix=np.nonzero(inner);i=lab[iy,ix];err=np.abs(P[i,0]*ix+P[i,1]*iy+P[i,2]-raw[iy,ix]);return V[:,:2],V[:,2],T,ring,float(np.median(err)),float(np.percentile(err,90))

def shade_mask(M,az,el,k=1):
    """Ombre portée du LiDAR pour un soleil donné, sur la cellule centrale (une valeur sur k). Décalages entiers : rapide."""
    s=M.flat[::k,::k];n=len(s);r=RES*k;c=int(CELL/r);lo=(n-c)//2;out=np.zeros((c,c),bool);base=s[lo:lo+c,lo:lo+c]+.6;t=np.tan(el)
    for d in np.arange(1.,min(60.,45/t),r):
        x=int(round(np.sin(az)*d/r));y=int(round(-np.cos(az)*d/r));out|=s[lo+y:lo+y+c,lo+x:lo+x+c]-d*t>base
    return out
W=np.array([.21,.72,.07],np.float32)
def ground(cache,i,M,sun):
    """Photo linéaire, ombre prévue, et sol nu : ni toit, ni arbre, ni eau."""
    im=np.array(Image.open(cache/f'{i}.ortho.png').convert('RGB')).astype(np.float32)/255;c=slice(int(CELL/RES),int(2*CELL/RES));n=im.shape[0];up=lambda a:nd.zoom(a.astype(np.float32),n/a.shape[0],order=1)
    L=im**2.2;sh=np.clip(up(nd.gaussian_filter(shade_mask(M,*sun).astype(np.float32),.8)),0,1);veg=up((M.flat-M.mnt)[c,c]>2.2)>.5;bld=up(M.built[c,c])>.5
    return L,sh,veg,bld
def gain(a):
    """Rapport soleil/ombre du sol nu sur une cellule, par couleur."""
    cache,gx,gy,sun=a;M=Mosaic(cache,gx,gy);M.built=np.zeros((M.n,M.n),bool);L,sh,veg,_=ground(cache,cell_id(gx,gy),M,sun);Y=L@W;k=~nd.binary_dilation(veg|_,iterations=4);a=k&(L[...,0]>L[...,2]*.75)&(sh<.02)&(Y>.05)&(Y<.6);b=k&(sh>.98)&(Y<.12)&(Y>.004)
    return [(np.median(L[a],0)/np.median(L[b],0)).tolist(),(np.median(L[a],0)/np.median(L[a]@W)).tolist()] if a.sum()>40000 and b.sum()>20000 else None
def lit(cache,i,M,sun,g):
    """Photo aux ombres atténuées ; sous les arbres, teinte du sol voisin."""
    L,sh,veg,bld=ground(cache,i,M,sun);Y=L@W;water=nd.gaussian_filter(((L[...,2]>L[...,0]*1.35)&(sh<.5)).astype(np.float32),6)>.6
    n0=Y.shape[0]
    # ombre prévue ET effectivement sombre ; lissée pour ne pas dessiner de liseré à sa limite
    dark=nd.gaussian_filter(sh*np.clip((.13-nd.gaussian_filter(Y,1.5))/.07,0,1)*~water,1.6);edge=np.clip(4*dark*(1-dark),0,1)[...,None]
    G,tone=np.asarray(g,np.float32);L=L*(1+(G*.85-1)*dark[...,None]);green=np.clip((L[...,1]/np.maximum(np.maximum(L[...,0],L[...,2]),1e-4)-1.)/.12,0,1);k=(dark*(1-green)*~veg)[...,None]*.6;L=L*(1-k)+(L@W)[...,None]*tone*k;soft=np.stack([nd.median_filter(L[...,q],7) for q in range(3)],-1);L=L*(1-edge*.8)+soft*edge*.8;Y=L@W
    # arbres isolés seulement : sous un bois ou un parc dense, le vert de la photo reste
    hide=veg&~bld;wood=nd.zoom(nd.uniform_filter((veg&~bld)[::8,::8].astype(np.float32),15),8,order=1)[:n0,:n0];hide&=wood<.45
    if hide.any() and (~hide).mean()>.1:
        k=(~hide).astype(np.float32);bl=nd.gaussian_filter(k,14)+1e-3;fill=np.stack([nd.gaussian_filter(L[...,q]*k,14)/bl for q in range(3)],-1);m=nd.gaussian_filter(hide.astype(np.float32),1.2)[...,None];grain=(Y/np.maximum(nd.gaussian_filter(Y,6),.01))[...,None];L=L*(1-m)+fill*np.clip(grain,.8,1.2)*m
    return Image.fromarray((np.clip(L,0,1)**(1/2.2)*255+.5).astype(np.uint8))

def trees(cache,i,M):
    c=int(CELL/RES);h=np.nan_to_num((M.mns-M.mnt),nan=0.);h[M.built|(nd.binary_dilation(M.built,iterations=2)&(h>0)&False)]=0
    irc=np.array(Image.open(cache/f'{i}.irc.png').convert('RGB')).astype(np.float32);m=int(MARGIN/RES);ir=irc[m:m+c,m:m+c];ndvi=np.zeros_like(h);ndvi[c:2*c,c:2*c]=(ir[...,0]-ir[...,1])/np.maximum(ir[...,0]+ir[...,1],1);ndvi=nd.uniform_filter(ndvi,5)
    s=nd.gaussian_filter(np.clip(h,0,40),1.3);out=[];used=np.zeros_like(h,bool);pk=(s==nd.maximum_filter(s,5))&(s>2.6);ys,xs=np.nonzero(pk);o=np.argsort(-s[ys,xs])
    for y,x in zip(ys[o],xs[o]):
        if used[y,x]:continue
        t=float(s[y,x]);r=min(6.5,max(1.2,.9+.24*t));k=int(np.ceil(r/RES));w=(slice(max(0,y-k),y+k+1),slice(max(0,x-k),x+k+1));Y,X=np.ogrid[w[0].start:min(w[0].stop,h.shape[0]),w[1].start:min(w[1].stop,h.shape[1])];disc=(Y-y)**2+(X-x)**2<=(r/RES)**2;hw=h[w]
        crown=disc&(hw>.45*t);used[w]|=disc
        if not(c<=y<2*c and c<=x<2*c) or crown.sum()*RES*RES<3 or ndvi[y,x]<.06:continue
        R=min(r,float(np.sqrt(crown.sum()*RES*RES/np.pi)));out.append((((x-c)+.5)*RES-CELL/2,((y-c)+.5)*RES-CELL/2,float(np.nan_to_num(M.mnt[y,x])),float(np.percentile(hw[crown],97)),R,float(ndvi[y,x])))
    return out

def work(a):
    cache,out,gx,gy,table,sun,EXTRA[0],g,only=a;i=cell_id(gx,gy);t=time.time();M=Mosaic(cache,gx,gy);M.built=np.zeros((M.n,M.n),bool);rec=record(i);b=bounds(gx,gy);cx,cn=(b[0]+b[2])/2,(b[1]+b[3])/2
    for y in range(-1,2):
        for x in range(-1,2):
            if vector(cell_id(gx+x,gy+y)).exists():
                for _,p,m in pieces(rec if not(x or y) else record(cell_id(gx+x,gy+y))):
                    r=M.mask(shapely.Polygon(m['ringsL93'][0],m['ringsL93'][1:]))
                    if r:M.built[r[0]]|=r[1]
    if only:lit(cache,i,M,sun,g).save(out/f'{i}.webp',quality=78,method=6);return dict(cell=i)
    V,T,B,errs=[],[],[],[];nv=0
    for cid,p,m in pieces(rec):
        q=table.get(cid)
        if not q or q['eave'] is None or declared(p) or m['areaM2']<6:continue
        poly=shapely.Polygon(m['ringsL93'][0],m['ringsL93'][1:])
        if not poly.is_valid:continue
        r=roof(M,poly,q['ground']+1.2,q['ridge']+3.5)
        if r is None:continue
        P,Z,F,(s,n),e50,e90=r;v=np.c_[(P[:,0]-cx)*100,Z*100,(cn-P[:,1])*100]
        if nv+len(v)>65000*8:raise RuntimeError('cellule trop dense '+i)
        V.append(np.clip(np.round(v),-32768,32767).astype('<i2'));T.append((F+nv).astype('<u4'));B.append([cid,nv,len(v),sum(map(len,T[:-1])),len(F),s+nv,n]);errs.append((e50,e90,len(F)));nv+=len(v)
    tr=trees(cache,i,M);im=lit(cache,i,M,sun,g);im.save(out/f'{i}.webp',quality=78,method=6)
    V=np.concatenate(V) if V else np.zeros((0,3),'<i2');T=np.concatenate(T) if T else np.zeros((0,3),'<u4');W=np.array([(x*100,g*100,z*100,h*10,r*20,n*100) for x,z,g,h,r,n in tr],np.float64).reshape(-1,6)
    head=json.dumps({'cell':i,'source':rec['contentSHA256'],'vertices':len(V),'triangles':len(T),'trees':len(W),'buildings':B},separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    # sommets puis indices en différences : se compriment bien
    body=MAGIC+struct.pack('<I',len(head))+head+np.diff(V,axis=0,prepend=np.zeros((1,3),'<i2')).astype('<i2').T.tobytes()+(b'\0\0' if len(V)*6%4 else b'')+np.diff(T.ravel().astype('<i4'),prepend=0).astype('<i4').tobytes()+np.round(W).astype('<i2').T.tobytes()
    (out/f'{i}.m79').write_bytes(gzip.compress(body,9,mtime=0));e=np.array(errs) if errs else np.zeros((1,3))
    return dict(cell=i,buildings=len(B),triangles=len(T),trees=len(W),bytes=(out/f'{i}.m79').stat().st_size,photo=(out/f'{i}.webp').stat().st_size,err50=float(np.nanmedian(e[:,0])),err90=float(np.nanmedian(e[:,1])),s=round(time.time()-t,1))

def heights(cache,cells):
    parts=collections.defaultdict(list);props={}
    for gx,gy in cells:
        for cid,p,m in pieces(record(cell_id(gx,gy))):parts[cid].append(shapely.Polygon(m['ringsL93'][0],m['ringsL93'][1:]));props[cid]=p
    big=Mosaic.__new__(Mosaic);xs=[c[0] for c in cells];ys=[c[1] for c in cells];big.b=bounds(min(xs),max(ys))[:2]+bounds(max(xs),min(ys))[2:];w=int(round((big.b[2]-big.b[0])/RES));h=int(round((big.b[3]-big.b[1])/RES));big.n=max(w,h);big.mns=np.full((big.n,big.n),np.nan,np.float32);big.mnt=big.mns.copy();c=int(CELL/RES);m=int(MARGIN/RES)
    for y in range(min(ys),max(ys)+1):
        for x in range(min(xs),max(xs)+1):
            if (cache/f'{cell_id(x,y)}.mns.tif').exists():
                r,q=(y-min(ys))*c,(x-min(xs))*c
                for k in ('mns','mnt'):getattr(big,k)[r:r+c,q:q+c]=raster(cache,cell_id(x,y),k)[m:m+c,m:m+c]
    big.flat=nd.median_filter(np.nan_to_num(big.mns,nan=-50),3);out={};shapes={}
    for cid,ps in parts.items():
        g=shapely.union_all([shapely.make_valid(p) for p in ps],grid_size=.001);shapes[cid]=g
        if g.area<4 or g.geom_type not in('Polygon','MultiPolygon'):continue
        r=measure(big,g)
        if r:out[cid]=r
    return out,shapes,props
def topo(cache,shapes,table):
    """Attributs BD TOPO de l'objet qui recouvre le mieux l'emprise ; sert aussi de contrôle indépendant des hauteurs."""
    F={};
    for f in sorted(cache.glob('bdtopo_*.json')):
        for q in json.loads(f.read_bytes())['features']:F[q['properties']['cleabs']]=q
    if not F or not shapes:return np.empty((0,2)),len(F)   # îlot sans bâtiment
    P=[q['properties'] for q in F.values()];G=shapely.force_2d(shapely.make_valid(np.array([shapely.geometry.shape(q['geometry']) for q in F.values()])));tree=shapely.STRtree(G);ids=list(shapes);S=np.array([shapes[i] for i in ids]);a,b=tree.query(S,predicate='intersects');area=shapely.area(shapely.intersection(S[a],G[b]));best={}
    for k in np.argsort(area):best[a[k]]=(b[k],area[k])
    pairs=[]
    for k,(j,ar) in best.items():
        i=ids[k];p=P[j]
        if ar<.5*S[k].area:continue
        t=table.setdefault(i,dict(ground=None,up=None,eave=None,ridge=None));t.update(floors=p['nombre_d_etages'],year=int(p['date_d_apparition'][:4]) if p['date_d_apparition'] else None,walls=p['materiaux_des_murs'] or None,tiles=p['materiaux_de_la_toiture'] or None,use=p['usage_1'])
        if t['eave'] is not None and p['altitude_minimale_toit'] is not None and ar>.85*G[j].area and ar>.85*S[k].area:pairs.append((t['eave']-p['altitude_minimale_toit'],t['ground']-(p['altitude_minimale_sol'] or np.nan)))
    return np.array(pairs,float).reshape(-1,2),len(F)
def cadastre(cache,shapes):
    """Part des emprises OSM confirmées par le cadastre publié le plus récent (recouvrement ≥ 80 %)."""
    if not shapes:return dict(objects=0,confirmed=0,partial=0,absent=0)
    inv=None;G=[]
    for f in sorted(cache.glob('cadastre-*.json.gz')):
        for q in json.loads(gzip.open(f).read())['features']:G.append(shapely.geometry.shape(q['geometry']))
    G=np.array(G);import math
    def fwd(c):
        n,C,e=.725607765053267,11754255.426096,.0818191910428158;phi=np.radians(c[:,1]);iso=np.arctanh(np.sin(phi))-e*np.arctanh(e*np.sin(phi));r=C*np.exp(-n*iso);t=n*np.radians(c[:,0]-3);return np.c_[700000+r*np.sin(t),12655612.049876-r*np.cos(t)]
    S=np.array(list(shapes.values()));b=shapely.total_bounds(S);G=shapely.make_valid(shapely.transform(G,fwd));t=shapely.bounds(G);G=G[(t[:,2]>b[0])&(t[:,0]<b[2])&(t[:,3]>b[1])&(t[:,1]<b[3])];tree=shapely.STRtree(G);a,c=tree.query(S,predicate='intersects');cov=np.zeros(len(S));np.add.at(cov,a,shapely.area(shapely.intersection(S[a],G[c])));cov/=np.maximum(shapely.area(S),.01);return dict(objects=len(G),confirmed=int((cov>.8).sum()),partial=int(((cov>.2)&(cov<=.8)).sum()),absent=int((cov<=.2).sum()))
# Repli quand le bloc ne permet pas la mesure (mer, colline) : soleil et rapport soleil/ombre mesurés sur les six cellules-témoins de la première couronne.
SUN=(3.5605,.8901);GAIN=[[10.596,6.078,3.638],[.988,1.01,.967]]
def find_sun(cache,cells):
    """Soleil de la prise de vue : celui dont l'ombre LiDAR recouvre le mieux les pixels sombres du sol."""
    def built(q):
        try:
            with rasterio.open(cache/f'{cell_id(*q)}.mns.tif') as s,rasterio.open(cache/f'{cell_id(*q)}.mnt.tif') as t:v=s.read(1)[::4,::4]-t.read(1)[::4,::4]
            return float(((v>4)&(v<60)).mean()*(np.abs(v)<.5).mean())
        except Exception:return -1.
    # la cellule du milieu peut être en mer ou en colline : on prend celle où des bâtiments portent ombre sur du sol nu
    gx,gy=max([cells[len(cells)//2]]+cells[::max(1,len(cells)//40)],key=built);M=Mosaic(cache,gx,gy);c=slice(int(CELL/RES),int(2*CELL/RES));im=np.array(Image.open(cache/f'{cell_id(gx,gy)}.ortho.png').convert('RGB').resize((250,250),Image.BOX)).astype(np.float32)@np.array([.3,.59,.11],np.float32);low=(M.flat-M.mnt)[c,c][::2,::2]<.8;y=im[low];y=(y-y.mean())/y.std();best=(-9,)
    for step in (0,1):
        A=np.radians(np.arange(90,271,15)) if not step else best[1]+np.radians(np.arange(-9,10,3));E=np.radians(np.arange(30,71,8)) if not step else best[2]+np.radians(np.arange(-6,7,3))
        for a in A:
            for e in E:
                s=shade_mask(M,a,e,2)[low].astype(np.float32)
                if s.std()>.01:best=max(best,(float(-(((s-s.mean())/s.std())*y).mean()),float(a),float(e)))
    return best if best[0]>.12 else (best[0],*SUN)

def main():
    p=argparse.ArgumentParser();p.add_argument('--cache',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--cells',nargs='*');p.add_argument('--workers',type=int,default=2);p.add_argument('--table',type=Path,default=GAME/'data/v79/marseille-heights.json');p.add_argument('--grid',type=int,nargs=4,default=(-6,6,-6,6));p.add_argument('--vectors',type=Path);p.add_argument('--side',type=int,default=160,help='pixels par cellule de la vue d’ensemble');p.add_argument('--keep',type=int,nargs=4,help='x0 x1 y0 y1 : cellules fabriquées ; les autres de la grille ne servent que de voisines');p.add_argument('--photos',action='store_true',help='refait seulement les photos, garde les relevés');a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True);EXTRA[0]=a.vectors;x0,x1,y0,y1=a.grid
    every=[(x,y) for y in range(y0,y1+1) for x in range(x0,x1+1) if vector(cell_id(x,y)).exists() and (a.cache/f'{cell_id(x,y)}.mns.tif').exists()];t=time.time()
    keep=a.cache/'heights.json'
    if (a.cells or a.photos) and keep.exists():table,report,sun=json.loads(keep.read_text())
    else:
        table,shapes,props=heights(a.cache,every);print('hauteurs',len(table),f'{time.time()-t:.0f} s',flush=True);pairs,n=topo(a.cache,shapes,table);sun=find_sun(a.cache,every);q=lambda v:dict(n=0) if not np.isfinite(v).any() else dict(n=int(np.isfinite(v).sum()),medianM=round(float(np.nanmedian(v)),2),absP50=round(float(np.nanmedian(abs(v))),2),absP90=round(float(np.nanpercentile(abs(v),90)),2))
        report=dict(buildings=len(shapes),declaredByOSM=sum(map(declared,props.values())),measured=sum(v['eave'] is not None for v in table.values()),noVolumeSeen=sum(v['up'] is not None and v['eave'] is None for v in table.values()),withFloors=sum(bool(v.get('floors')) for v in table.values()),withYear=sum(bool(v.get('year')) for v in table.values()),bdtopoObjects=n,eaveMinusBDTOPO=q(pairs[:,0]),groundMinusBDTOPO=q(pairs[:,1]),cadastre=cadastre(a.cache,shapes),sun=dict(match=round(sun[0],3),azimuthDeg=round(np.degrees(sun[1])),elevationDeg=round(np.degrees(sun[2]))))
        keep.write_text(json.dumps([table,report,sun]));print(json.dumps(report,ensure_ascii=False),f'{time.time()-t:.0f} s',flush=True)
    # hors du centre, les cellules déjà livrées ne sont pas refaites
    todo=[c for c in every if (not a.cells or cell_id(*c) in a.cells) and (not a.keep or a.keep[0]<=c[0]<=a.keep[1] and a.keep[2]<=c[1]<=a.keep[3]) and not(a.vectors and (VECTORS/f'{cell_id(*c)}.vector.json.gz').exists())];rows=[]
    with ProcessPoolExecutor(a.workers) as ex:
        G=[v for v in ex.map(gain,[(a.cache,x,y,sun[1:]) for x,y in every[::max(1,len(every)//24)]]) if v];g=np.median(np.array(G),0).tolist() if G else GAIN;report['shadowGain']=[round(v,2) for v in g[0]];print('soleil/ombre',report['shadowGain'],len(G),flush=True)
        for r in ex.map(work,[(a.cache,a.output,x,y,table,sun[1:],a.vectors,g,a.photos) for x,y in todo]):rows.append(r);print(json.dumps(r),flush=True)
    if a.cells:return
    # vue d'ensemble pour l'horizon : 13 × 13 cellules, 1,56 m par pixel
    side=a.side;xs=[x for x,_ in every];ys=[y for _,y in every];big=Image.new('RGB',(side*(max(xs)-min(xs)+1),side*(max(ys)-min(ys)+1)))
    for y in range(min(ys),max(ys)+1):
        for x in range(min(xs),max(xs)+1):
            f=a.output/f'{cell_id(x,y)}.webp';f=f if f.exists() else a.cache/f'{cell_id(x,y)}.ortho.png'
            if f.exists():big.paste(Image.open(f).convert('RGB').resize((side,side),Image.LANCZOS),((x-min(xs))*side,(y-min(ys))*side))
    big.save(a.output/'ensemble.webp',quality=80,method=6)
    # table compacte lue par le jeu : décimètres NGF, une ligne par bâtiment
    u=['Indifférencié','Résidentiel','Commercial et services','Industriel','Religieux','Annexe','Agricole','Sportif'];d=lambda v:'' if v is None else str(int(round(v*10)));lines=[]
    for i in sorted(table):
        v=table[i]
        if v['eave'] is None and not v.get('floors') and not v.get('year'):continue
        lines.append(','.join([i.replace('osm/way/','w').replace('osm/relation/','r'),d(v['ground']) if v['eave'] is not None else '',d(v['eave']),d(v['ridge']),str(v.get('floors') or ''),str(v.get('year') or ''),v.get('walls') or '',v.get('tiles') or '',str(u.index(v['use'])) if v.get('use') in u else '']).rstrip(','))
    rc=json.loads((a.cache/'RECEIPT.json').read_text());rcpt=dict(date=rc['date'],license=rc['license'],attribution=rc['attribution'],files=len(rc['files']),filesSHA256=hashlib.sha256(json.dumps(rc['files'],sort_keys=True).encode()).hexdigest())
    a.table.write_text(json.dumps(dict(schema='soma-v79/marseille-heights/1',units='dm',verticalDatum='NGF-IGN69',columns=['id','ground','eave','ridge','floors','year','walls','roof','use'],receipt=rcpt,report=report,rows='\n'.join(lines)),ensure_ascii=False,separators=(',',':'))+'\n')
    files={f.name:dict(bytes=f.stat().st_size,sha256=hashlib.sha256(f.read_bytes()).hexdigest()) for f in sorted(a.output.iterdir()) if f.suffix in('.webp','.m79')}
    old=json.loads((a.output/'manifest.json').read_text())['report'] if a.photos else None
    (a.output/'manifest.json').write_text(json.dumps(dict(schema='soma-v79/marseille-cells/1',receipt=rcpt,overview=dict(x=min(xs)*CELL-CELL/2,z=min(ys)*CELL-CELL/2,w=(max(xs)-min(xs)+1)*CELL,h=(max(ys)-min(ys)+1)*CELL),report=old or dict(cells=len(rows),triangles=sum(r['triangles'] for r in rows),trees=sum(r['trees'] for r in rows),roofErrorMedianM=round(float(np.nanmedian([r['err50'] for r in rows])),3),roofErrorP90M=round(float(np.nanmedian([r['err90'] for r in rows])),3)),files=files),ensure_ascii=False,indent=1)+'\n');print('terminé',len(rows),sum(v['bytes'] for v in files.values()),f'{time.time()-t:.0f} s')
if __name__=='__main__':main()
