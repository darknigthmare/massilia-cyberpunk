"""Marseille mesurée (v0.79, lot 25) — relief et photo de l'horizon : 32 × 32 km autour du Vieux-Port.

Relief : IGN RGE ALTI 5 m, moyenne par maille de 100 m, NGF-IGN69 ; sans donnée (mer) = 0. Photo : IGN BD ORTHO.
Usage : python v79_marseille_horizon.py --rasters DOSSIER_NORMALISE --output game/art/marseille
"""
import argparse,base64,gzip,hashlib,io,json,sys,urllib.parse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from v79_marseille_fetch import ORIGIN,WMS,get
STEP,HALF,SIDE=100,16000,2048
def main():
    import numpy as np,rasterio
    from PIL import Image
    from scipy import ndimage as nd
    p=argparse.ArgumentParser();p.add_argument('--rasters',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    x0,n0=ORIGIN[0]-HALF,ORIGIN[1]+HALF;n=2*HALF//STEP+1;S=np.zeros((n,n));C=np.zeros((n,n));used=0
    for f in sorted(a.rasters.rglob('*.tif')):
        with rasterio.open(f) as d:
            b=d.bounds
            if b.right<x0-60 or b.left>x0+2*HALF+60 or b.top<n0-2*HALF-60 or b.bottom>n0+60:continue
            used+=1;v=d.read(1);h,w=v.shape;e=b.left+(np.arange(w)+.5)*d.res[0];q=b.top-(np.arange(h)+.5)*d.res[1];i=np.rint((e-x0)/STEP).astype(int);j=np.rint((n0-q)/STEP).astype(int);I,J=np.meshgrid(i,j);k=(v!=d.nodata)&(v>-50)&(I>=0)&(I<n)&(J>=0)&(J<n);np.add.at(S,(J[k],I[k]),v[k]);np.add.at(C,(J[k],I[k]),1)
    H=np.where(C>60,S/np.maximum(C,1),0);H[H<.3]=0;q=np.round(H*10).astype('<i2')
    B=Image.new('RGB',(SIDE,SIDE));m=SIDE//2
    for r in range(2):
        for c in range(2):
            bb=(x0+c*HALF,n0-(r+1)*HALF,x0+(c+1)*HALF,n0-r*HALF);u=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='ORTHOIMAGERY.ORTHOPHOTOS.BDORTHO',STYLES='',CRS='EPSG:2154',BBOX=','.join(map(str,bb)),WIDTH=m,HEIGHT=m,FORMAT='image/jpeg');B.paste(Image.open(io.BytesIO(get(WMS+'?'+urllib.parse.urlencode(u))[1])).convert('RGB'),(c*m,r*m))
    # hors des dalles photographiées (large), le blanc du service devient la teinte de la mer voisine
    A=np.array(B);void=(A>250).all(-1);sea=nd.zoom((H==0).astype(np.uint8),SIDE/n,order=0)[:SIDE,:SIDE].astype(bool)&~void;tone=np.median(A[sea],0);k=nd.gaussian_filter(nd.binary_dilation(void&(nd.uniform_filter(void.astype(np.float32),15)>.5),iterations=4).astype(np.float32),3)[...,None];B=Image.fromarray(np.where(nd.binary_dilation(void,iterations=1)[...,None]&(k>.3),tone,A*(1-k)+tone*k).astype(np.uint8))
    B.save(a.output/'horizon.webp',quality=78,method=6);data=gzip.compress(json.dumps(dict(schema='soma-v79/marseille-horizon/1',units='dm',verticalDatum='NGF-IGN69',x=-HALF,z=-HALF,step=STEP,cols=n,rows=n,heights=base64.b64encode(q.tobytes()).decode()),separators=(',',':')).encode(),9,mtime=0);(a.output/'horizon.json.gz').write_bytes(data);print(used,'dalles',len(data),(a.output/'horizon.webp').stat().st_size,'max',H.max(),'mer',round(float((H==0).mean()),2))
if __name__=='__main__':main()
