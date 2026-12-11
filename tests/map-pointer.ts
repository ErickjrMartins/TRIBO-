import type {Page} from 'playwright';

export async function mapPoint(page:Page,dx:number,dy:number){
  const box=(await page.locator('#world').boundingBox())!;
  const pitch=.22,vertical=1-.36*pitch,shear=.66*pitch;
  const scale=(1+shear/2)/vertical+.035*pitch;
  const zoom=Math.max(1.05,box.height*.115/(82*.51));
  const perspective=1-shear/box.height*(dy*zoom/scale);
  return [box.x+box.width/2+dx*zoom/perspective,box.y+box.height/2+dy*zoom*vertical/perspective] as const;
}
