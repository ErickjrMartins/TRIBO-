const bookArt=import.meta.glob<string>('./book-art/*/*.png',{eager:true,query:'?url',import:'default'});
const skillArt=import.meta.glob<string>('./skill-art/*/*.png',{eager:true,query:'?url',import:'default'});

function icon(src:string,className:string){
  const image=new Image();
  image.src=src;
  image.alt='';
  image.className=className;
  return image;
}

export const bookIcon=(path:string)=>icon(bookArt['./book-art/'+path],'item-icon book-icon');
export const skillIcon=(path:string)=>icon(skillArt['./skill-art/'+path],'skill-icon');
