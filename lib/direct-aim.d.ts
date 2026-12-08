import type {WorldcraftDocument,WorldcraftSetup} from './worldcraft-model';
export type DirectPowerMode='set'|'hold';
export type DirectCharge={level:number;mode:DirectPowerMode;source:'keyboard'|'pointer'};
export const DIRECT_DETENTS:Readonly<{originX:number;yaw:number;elevation:number;charge:number}>;
export const DIRECT_COARSE:number;
export function directDragSetup(world:WorldcraftDocument,anchor:WorldcraftSetup,dx:number,dy:number,pointerType?:string):WorldcraftSetup;
export function directNudge(world:WorldcraftDocument,setup:WorldcraftSetup,control:'originX'|'yaw'|'elevation'|'charge',steps:number):WorldcraftSetup;
export function directReleaseCharge(world:WorldcraftDocument,mode:DirectPowerMode,selected:number,heldMs:number):number;
export function directKeyIgnored(event:{metaKey?:boolean;ctrlKey?:boolean;altKey?:boolean;code:string;target:unknown}):boolean;
export function directKeyAction(code:string,options?:{shift?:boolean;repeat?:boolean}):{kind:'nudge';control:'originX'|'yaw'|'elevation'|'charge';steps:number}|{kind:'charge'|'cancel'|'view'|'retry'|'mode'}|null;
export type DirectAimIO={
 world():WorldcraftDocument;setup():WorldcraftSetup;canAim():boolean;canFire():boolean;
 apply(setup:WorldcraftSetup):void;fire(charge:number):void;onCharge(state:DirectCharge|null):void;
 mode():DirectPowerMode;toggleMode():void;view():void;retry():void;stop():void;notice?(text:string):void;
};
export type DirectAimController={begin(source:'keyboard'|'pointer'):boolean;release(source?:'keyboard'|'pointer'):boolean;cancel(reason?:string):boolean;charging():{start:number;mode:DirectPowerMode;source:string}|null;dragging():boolean;dispose():void};
export function installDirectAim(canvas:HTMLCanvasElement,io:DirectAimIO,options?:{now?:()=>number;frame?:(cb:()=>void)=>number;cancelFrame?:(id:number)=>void;win?:Window;doc?:Document}):DirectAimController;
