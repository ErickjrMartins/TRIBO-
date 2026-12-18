export const artifactSlots={
  stone:'Pedra',
  necklace:'Colar',
  ring:'Anel',
  rune:'Runa',
  orb:'Orbe',
  tesseract:'Tesseracto',
  talisman:'Talismã',
  tiara:'Tiara',
} as const;

export type ArtifactSlotId=keyof typeof artifactSlots;
export type ArtifactSlot=typeof artifactSlots[ArtifactSlotId];
export const artifactSlotNames=Object.values(artifactSlots);
export const isArtifactSlot=(slot:unknown):slot is ArtifactSlot=>artifactSlotNames.some(name=>name===slot);
