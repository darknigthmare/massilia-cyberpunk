"""Marseille mesurée (v0.79, lot 27) — profondeur de la mer autour de la ville, 32 × 32 km autour du Vieux-Port.

Source : EMODnet Bathymetry, modèle numérique de terrain (≈ 115 m, moyenne par maille), © EMODnet Bathymetry Consortium,
CC-BY 4.0. Zéro du modèle : plus basse mer astronomique ; l'écart au NGF-IGN69 (quelques décimètres) n'est pas corrigé.
Ni carte marine, ni relevé de port : ne sert pas à naviguer. Rééchantillonné à 100 m, dans le repère commun du jeu.
Usage : python v79_marseille_mer.py --output game/art/marseille [--source fichier.tif]
"""
import argparse,base64,gzip,io,json,sys,urllib.parse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from v79_marseille_fetch import ORIGIN,get
STEP,HALF=100,16000
URL='https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&CoverageId=emodnet__mean&format=image/tiff&subset=Lat(43.10,43.50)&subset=Long(5.10,5.65)'
def main():
    import numpy as np,rasterio
    from pyproj import Transformer
    from scipy import ndimage as nd
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--source',type=Path);a=p.parse_args()
    with rasterio.open(a.source or io.BytesIO(get(URL)[1])) as d:v=d.read(1).astype(float);t=d.transform
    n=2*HALF//STEP+1;x,z=np.meshgrid(np.arange(n)*STEP-HALF,np.arange(n)*STEP-HALF);lon,lat=Transformer.from_crs(2154,4326,always_xy=True).transform(ORIGIN[0]+x,ORIGIN[1]-z)
    c,r=~t*(lon,lat);assert c.min()>1 and r.min()>1 and c.max()<v.shape[1]-1 and r.max()<v.shape[0]-1,'emprise trop petite'
    depth=-nd.map_coordinates(v,[r-.5,c-.5],order=1);depth[depth<0]=0;q=np.round(depth*10).astype('<i2')
    data=gzip.compress(json.dumps(dict(schema='soma-v79/marseille-mer/1',units='dm',verticalDatum='LAT',source='EMODnet Bathymetry — DTM, emodnet__mean',license='CC-BY-4.0',x=-HALF,z=-HALF,step=STEP,cols=n,rows=n,depth=base64.b64encode(q.tobytes()).decode()),ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0)
    (a.output/'mer.json.gz').write_bytes(data);print(len(data),'octets ; mer',round(float((depth>0).mean()),2),'; max',depth.max().round(1),'m')
    for name,X,Z in (('Vieux-Port',-300,250),('Prado',0,4300),('large du Prado',-1500,4500),('Frioul',-4500,1500),('rade nord',-5000,-3000),('Sormiou',2500,9800)):print(f'  {name} : {depth[int((Z+HALF)/STEP),int((X+HALF)/STEP)]:.1f} m')
if __name__=='__main__':main()
