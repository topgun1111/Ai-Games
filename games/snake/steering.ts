/** Fare, parmak ve çubuğu yumuşatır: el titremesi yılanı sallamaz. Ekran bilmez; testi tests/snake.test.ts. */
const turn=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
/** İmleç başa bundan yakınsa (oyun birimi) yön değişmez. */
export const NEAR=1.8;
/** Çubuk bundan az itilirse (piksel) yön değişmez. */
export const STICK_DEAD=16;

export class Aim {
  /** Süzülmüş yön; null: henüz yön verilmedi. */
  heading:number|null=null;
  reset(){this.heading=null;}
  /** dx, dz: baştan imlece uzaklık. İmleç yakınken aynı el oynaması yönü daha çok değiştirir; o yüzden yakında daha ağır izlenir. */
  point(dx:number,dz:number,dt:number){const d=Math.hypot(dx,dz);return d<NEAR?this.heading:this.follow(Math.atan2(dz,dx),4+8*Math.min(1,(d-NEAR)/6),dt);}
  /** dx, dy: çubuğun itilişi (yukarı artı). */
  stick(dx:number,dy:number,dt:number){const d=Math.hypot(dx,dy);return d<STICK_DEAD?this.heading:this.follow(Math.atan2(dy,dx),6+6*Math.min(1,(d-STICK_DEAD)/40),dt);}
  private follow(to:number,rate:number,dt:number){
    if(this.heading===null)return this.heading=to;
    const d=turn(this.heading,to);
    // Büyük dönüş isteği bekletilmez; yalnız küçük oynamalar süzülür.
    return this.heading+=d*(1-Math.exp(-dt*rate*(1+2.5*Math.min(1,Math.abs(d)/1.2))));
  }
}
