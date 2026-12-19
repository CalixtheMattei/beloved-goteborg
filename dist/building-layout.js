// Shared by the renderer and the offline coverage report.
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
export function terrainAt(grid,elevation,x,z){
 const u=clip((x+3200)/8,0,749.9999),v=clip((z+2500)/8,0,624.9999),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=i+j*751;
 const h=(a+b<=1?grid[o]*(1-a-b)+grid[o+1]*a+grid[o+751]*b:grid[o+752]*(a+b-1)+grid[o+751]*(1-a)+grid[o+1]*(1-b))*.01;
 const distance=Math.max(-3200-x,x-2800,-2500-z,z-2500);
 if(distance<=0)return h;
 const X=clip((x+10200)/50,0,399.999),Z=clip((z+11500)/50,0,439.999),m=Math.floor(X),n=Math.floor(Z),k=m+n*401,A=X-m,B=Z-n;
 const outer=(A+B<=1?elevation[k]*(1-A-B)+elevation[k+1]*A+elevation[k+401]*B:elevation[k+402]*(A+B-1)+elevation[k+401]*(1-A)+elevation[k+1]*(1-B))*.1;
 return h+(outer-h)*Math.min(1,distance/160);
}

export function outerSection([roof,rings],groundAt){
 const heights=rings[0].map(([x,z])=>groundAt(x,z));
 return [Math.max(roof,Math.max(...heights)+2.5),Math.min(...heights)-1.5,rings,1]
}

export function wallLayout([h,y,rings],groundAt){
 const [x,z]=rings[0][0];
 const sill=y+clip(groundAt(x,z)-y-.12,0,Math.min(2.4,Math.max(0,h-y-3)));
 const rows=Math.max(1,Math.round((h-sill)/3.45));
 return {sill,rows,style:bayStyle(x,z,h-sill)}
}

export function repeatsFor(length,rows,style){
 return rows>1&&length>=style.width*.65?Math.max(1,Math.round(length/style.width)):0
}

// A stable material per building, shared by every side and unaffected by
// camera position, source order or the presence of neighbouring objects.
export function bayStyle(x,z,height){
 const seed=Math.abs(Math.sin(x*73.817+z*24.115)*43212.34)%1;
 const historic=x>-920&&x<970&&z>-335&&z<1380;
 const options=historic?[0,1,2,3,4,5,14,15]:z>1600?[4,5,6,7,8,9]:height>24?[6,7,10,11,12,13]:[3,4,5,6,7,8,9,10,11];
 const tile=options[Math.floor(seed*options.length)];
 const widths=[8.5,8.5,8.5,3.2,4,4,11.5,5.75,6,8,3,3,3.3,3.3,3.3,3.3];
 return {tile,width:widths[tile]}
}
