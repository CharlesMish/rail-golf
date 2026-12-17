export const CURVED_GEOMETRY:'rail-golf-curved-receiver-v1';
export const CURVED_RECEIVERS:Readonly<{bow:Readonly<{label:string;chord:number;height:number;sagitta:number;segments:number;width:number;depth:number;centerY:number;pitch:number;friction:number;restitution:number;acousticRole:'bank'}>}>;
export function isCurvedKind(kind:unknown):kind is 'bow';
export function curvedProfile(kind:'bow'):[number,number][];
export function curvedMeshData(kind:'bow'):{positions:number[];indices:number[]};
export function curvedWorldVertices(record:{kind:'bow';x:number;z:number;yaw:number}):{x:number;y:number;z:number}[];
