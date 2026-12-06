const images=import.meta.glob<string>('./consumable-art/*/*.png',{eager:true,query:'?url',import:'default'});

export function consumableImage(path:string){
  const image=new Image();
  image.src=images['./consumable-art/'+path];
  image.alt='';
  image.className='item-icon consumable-icon';
  return image;
}
