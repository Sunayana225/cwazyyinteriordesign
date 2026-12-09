/** Bounded pixel-density fallback; never changes model geometry or completed views. */
export class InteractionResolution {
 private scale=1;
 private active=false;
 begin(active:boolean,dense=false){if(!active)this.reset();else if(!this.active&&dense)this.scale=.5;this.active=active;return this.scale;}
 record(ms:number){if(this.active&&Number.isFinite(ms)&&ms>12)this.scale=.5;}
 reset(){this.active=false;this.scale=1;}
}
