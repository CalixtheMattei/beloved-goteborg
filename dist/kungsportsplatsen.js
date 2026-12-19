// Match both endpoints to prevent a resurvey or reordered data assigning
// an old photograph to a different property. Dimensions are local metres.
const visitor={file:'stop',lintel:7.88,stone:0xe6decf,hip:2.55};
const johannes={file:'cross',lintel:8.33,stone:0xf0d6a5,hip:3.37};
const centrum={file:'centrum',lintel:7.67,stone:0xf1eddf};
export const fronts=[
 [5644,3,166.9,188.6,190.2,217.7,visitor],
 [5644,0,190.2,217.7,208.8,202.7,visitor],
 [5644,2,185.6,173.7,166.9,188.6,visitor],
 [5644,1,208.8,202.7,185.6,173.7,visitor],
 [5642,5,152.6,248.2,129.7,219.4,johannes],
 [5642,4,138.6,259.4,152.6,248.2,johannes],
 [5642,6,129.7,219.4,94.6,247.3,johannes],
 [6385,6,144.7,151.4,210.9,132.2,centrum],
 [6385,5,138.1,128.6,144.7,151.4,centrum]
];
