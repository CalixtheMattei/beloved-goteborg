const paths={
tram:'<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M5 13h14M9 2h6m-3 0v3M9 16h.1m5.9 0h.1M8 19l-2 3m10-3 2 3"/>',
bus:'<rect x="4" y="4" width="16" height="15" rx="3"/><path d="M4 13h16M8 16h.1m7.9 0h.1M7 19v2m10-2v2"/>',
ferry:'<path d="M3 13l9-4 9 4-3 6M6 19l-3-6m3-2V5h12v6M12 5V2m0 8v7M2 21q2-3 5 0 2 2 5-1 3 3 5 1 3-3 5 0"/>',
lines:'<path d="M9 6h12M9 12h12M9 18h12M3 6h.5M3 12h.5M3 18h.5"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
sun:'<circle cx="12" cy="12" r="4.4" fill="currentColor"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>',
moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" fill="#b8d7ff" stroke="#b8d7ff"/>',
layers:'<path d="M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
center:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
x:'<path d="M6 6l12 12M6 18 18 6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
camera:'<rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10l6-3v10l-6-3"/>',
route:'<circle cx="6" cy="5" r="2.3"/><circle cx="18" cy="19" r="2.3"/><path d="M9 5h7.5a3.5 3.5 0 0 1 0 7h-9a3.5 3.5 0 0 0 0 7H15"/>',
pause:'<path fill="currentColor" d="M6 4h3v16H6zm9 0h3v16h-3z"/>',play:'<path fill="currentColor" d="M6 4l13 8-13 8Z"/>'
};
export const icon=k=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
export function art(type,n,night=false){
 const ship=type==='ferry',tram=type==='tram';
 let svg=`<svg viewBox="0 0 310 114" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#07152f':'#557eaf'}"/><stop offset="1" stop-color="${night?'#39557f':'#bedcee'}"/></linearGradient><linearGradient id="glass" x2="0.45" y2="1"><stop stop-color="#335277"/><stop offset="1" stop-color="#132641"/></linearGradient></defs>
 <rect width="310" height="114" fill="url(#sky)"/>${night?'<path d="M75 11a18 18 0 1 0 16 26A17 17 0 0 1 75 11" fill="#daeaff"/><path d="M28 13h2m77 2h2m91 5h2m66-9h2" stroke="white" stroke-width="2"/>':'<circle cx="72" cy="31" r="19" fill="#ffefc0"/>'}
 <path fill="#ffffff49" d="M0 26h26q3-5 11-4 7-14 16 0 13 0 14 4M169 24h22q3-5 10-5 8-12 18 1 11-2 16 4"/>
 <path d="M0 48h10v-9h9v12h6V33l8-5 6 5v22h9V45h13v10h25V40l5-3 7 3v15h7V28h6v-8l3-14 3 14v8h5v24h7V36h14v21h8V42h13v17h22V37h11v18h13V38h11V13h13v8h5v28h8V39h10v14h17V30h10v13h19V31h7v50H0" fill="#4a6b93" opacity=".72"/>
 <path d="M0 48L310 82M47 58V18m4 41V18m-6 7h9m-6 0Q35 47 0 48m51-23q37 44 110 38" stroke="#d3e2e8" fill="none" stroke-width="2"/>
 <path d="M0 67l310 8v45H0" fill="#416788"/><path d="M0 94l310 9M-2 107l312 5M0 84l310 11" stroke="#89a5bb" stroke-width="1.4"/>`;
 if(ship)svg+=`<path d="M25 81h257l-19 19H47Z" fill="#152b48"/><path d="M25 81h257l-7 8H34Z" fill="#f3bf4b"/><path d="M51 81V57h199v24m-159-24V40h82v17" fill="#e1eff0"/><path d="M59 69h181M98 49h66" stroke="#244461" stroke-width="11" stroke-dasharray="14 3"/><path d="M132 40V24h10" stroke="white" fill="none" stroke-width="3"/><path d="M12 101h273m-220 6h96" stroke="#b7e7f2" stroke-width="2"/>`;
 else{
 svg+=`<g transform="translate(7 5) skewY(-3)"><path d="M0 105h310" stroke="#172c48" stroke-width="4"/><path d="M0 109h310" stroke="#d2e0e8"/>`;
 if(tram)svg+=`<path d="M0 24h310M178 57l-22-17 20-16h-12m12 0h10m-13 28-14-12 17-16" fill="none" stroke="#223b55" stroke-width="1.7"/>`;
 const count=tram?3:2;
 for(let j=0;j<count;j++){
 let x=tram?22+j*81:56+j*91,w=tram?79:89;
 svg+=`<g transform="translate(${x} 0)"><rect x="6" y="48" width="${w-15}" height="8" rx="3" fill="#546275"/><rect x="0" y="53" width="${w+3}" height="45" fill="#192d46"/><circle cx="14" cy="98" r="7" fill="#172135"/><circle cx="14" cy="98" r="3" fill="#738799"/><circle cx="65" cy="98" r="7" fill="#172135"/><circle cx="65" cy="98" r="3" fill="#738799"/><rect x="0" y="52" width="${w}" height="44" rx="3" fill="${tram?'#ffe5ab':'#009ddb'}"/><rect x="0" y="80" width="${w}" height="15" fill="${tram?'#12629e':'#009ddb'}"/><rect x="0" y="55" width="${w}" height="22" fill="url(#glass)"/><path d="M4 57h${w-10}" stroke="#87b2c4" stroke-width="2"/><path d="M5 55v22m19-22v22m20-22v22m17-22v22" stroke="#dce8ee" stroke-width="2"/><rect x="29" y="56" width="24" height="39" rx="2" fill="#14293b"/><path d="M31 58h9v23h-9zm12 0h8v23h-8z" fill="#416481"/><path d="M31 82h9v11h-9zm12 0h8v11h-8z" fill="#1665a0"/><path d="M8 59l-3 13h8l6-13zm61 0-5 13h6l6-13z" fill="#b3d6e933"/></g>`
 }
 svg+=`<g transform="translate(${tram?260:234} 0)"><path d="M0 52h15q9 0 12 14l4 24-5 7H0Z" fill="${tram?'#12629e':'#009ddb'}"/><path d="M0 53h15q8 0 11 13l2 13H0Z" fill="url(#glass)"/><path d="M0 78h28l1 4H0Z" fill="white"/><path d="M3 85h6m13 0h5" stroke="#fff4b8" stroke-width="3"/><text x="12" y="65" fill="#ffd675" text-anchor="middle" font-family="DM" font-weight="800" font-size="10">${n}</text></g></g>`
 }
 return svg+'</svg>'
}
