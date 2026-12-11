/**
 * 3D renders (Blender). Files live in public/art/. Converted to WebP at
 * 2000px on the long side; `blur` is a tiny inline placeholder.
 */

export type Render = {
  slug: string;
  title: string;
  src: string;
  width: number;
  height: number;
  blur: string;
  featured?: boolean;
};

export const renders: Render[] = [
  { slug: "cafe", title: "The caf\u00e9, after close", src: "/art/cafe.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADwAQCdASoNABAAAsBMJZwCsAEOy7VLXsAA/vtn5gwvhi0SPE9o5eFO9+rslJgS4aA71DMl9mj5nAAA" },
  { slug: "fridge", title: "Fridge light", src: "/art/fridge.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoNABAAAsBMJZwC7AD0i29xwygAAP76jNtK2VGEzQ3+cE2T8frj6+Dd4DYwt58iGVGxvA/P3lOXZcAA", featured: true },
  { slug: "elevator", title: "Tenth floor", src: "/art/elevator.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAAAQAgCdASoNABAAAsBMJYwCdAEOeqOFmu4AAP74ZxKUHivad35oL2Zv4qIfEDSXGgHM9dDyKaxfh/aqRFv0sRYekNo0HvfrIAA=", featured: true },
  { slug: "restroom", title: "Restroom, 2 a.m.", src: "/art/restroom.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRjYAAABXRUJQVlA4ICoAAAAwAQCdASoNABAAAsBMJaQAA3AA/vbMwqI3uxL41/EdWZWxAPV/DIpoAAA=", featured: true },
  { slug: "woods", title: "Fog in the woods", src: "/art/woods.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAAAQAgCdASoNABAAAsBMJQBOgCHiBSm5qcgAAP74aZ1eCipeXChkCEijvd4Y3oDfqZAfY11ack4zI6vbShgAAA==" },
  { slug: "porch", title: "The porch", src: "/art/porch.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAwAgCdASoNABAAAsBMJYwC7AYqDuN0zZJQAAD++2mqK1rBgY8l0u4nDSU2oXzAY8I4bhALN84glAmGuRIWEojAAAA=" },
  { slug: "bed", title: "Edge of the bed", src: "/art/bed.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoNABAAAsBMJZwAAudfmEjA+oAA/vrpWvUmadhyIZeN69qBDfMIAA==" },
  { slug: "hang-around", title: "Hanging around", src: "/art/hang-around.webp", width: 1920, height: 1006, blur: "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADwAQCdASoQAAgAAsBMJZQAAug1v1855DgA/vMB6B3gpWn37L1KI7KpPI3krvqO6W4rAIB0km1+yIE4s+De+AAA" },
  { slug: "kitchen", title: "Kitchen, late", src: "/art/kitchen.webp", width: 1920, height: 1006, blur: "data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAACwAQCdASoQAAgAAsBMJQBdgCFMjlYAAP77aexMdsXPA1Yfky1+ZUk2mi3CueDznuPKmi53p42wW9FMlgAAAA==" },
  { slug: "lakeside", title: "Lakeside, blue hour", src: "/art/lakeside.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADwAQCdASoNABAAAsBMJbACdAEUoSgm92AA/tnFnxaSfLhpAVKSj9sd+DmImf8nGf2nE3nAAAA=" },
  { slug: "afternoon", title: "Afternoon light", src: "/art/afternoon.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADwAQCdASoNABAAAsBMJZwAAudhBpBCewAA/vpfJh1mgYMIuVPkDTbmCFqhtmOprZOS/cZnPdV/zLFld96pDgAA" },
  { slug: "sunset", title: "Looking at the sunset", src: "/art/sunset.webp", width: 1920, height: 1006, blur: "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAACwAQCdASoQAAgAAsBMJZwAAuY9+goAAP712JcJYJr9VXN3ZlzrYA05Xm1caO15AwmAAAAA" },
  { slug: "pond", title: "Pond side", src: "/art/pond.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoNABAAAsBMJQBOgCHgvX3pvi4AAP75EXjT6OO+3iiftJ5pyXUnpBh/Ax1BUQknzRn1WN3WFDxzGGjMI3VB8cAA" },
  { slug: "river", title: "River, alone", src: "/art/river.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAADwAQCdASoNABAAAsBMJQBOgCPVi/r4PTAA/vYRfOXb2hbV3x7j4QLqfu/X6o/rbssgYlkF4TuVX7SD8RJv5lCTnlT6XLnpborcEiRIAAA=" },
  { slug: "shop", title: "The shop", src: "/art/shop.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAABQAgCdASoNABAAAsBMJYwC7AEPDxIf1Uu0FmAA/vsTp+r8/mapkWfhY2Dx4Y53x8ejrYWbrTy0jS+uc82T2E7tEjjuivh3hz8/EhutN2leK5EVY+IAAA==" },
  { slug: "city-street", title: "City street", src: "/art/city-street.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADwAQCdASoNABAAAsBMJZQCdAEQ+b5G4AAA/voCR0dHKLtCaTtU8ZiULKtGxtZ3cY98dmKIlAcy0KD2b9yQ8QtQ7JBAAA==" },
  { slug: "amber-room", title: "Amber room", src: "/art/amber-room.webp", width: 1920, height: 1006, blur: "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoQAAgAAsBMJbACdADRDbdDxAAA/vnI8/Wy0bdrycr96p6fC7imT1yrVCAuf+1Lhwrva9xeE3ruP5Mt36LEgAAA" },
  { slug: "walk-around", title: "Walk around", src: "/art/walk-around.webp", width: 1080, height: 566, blur: "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADwAQCdASoQAAgAAsBMJZQCdAEVzL/guIAA/vGMRsP0lDaISji+iyecAYpgwjsbyTMMUQ5eFoJB6hCwb0M/77H+NDMIAA==" },
  { slug: "rain", title: "Rain at the window", src: "/art/rain.webp", width: 1080, height: 1350, blur: "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADQAQCdASoNABAAAsBMJZgAAlw8sS/eAAD+9dzuf16+/5HVH/PiZ/g1hfY+il1weaFfIXMnbtgvv5bnAaSpHjVAb5/68Or++aVAAA==" },
  { slug: "window-seat", title: "Window seat", src: "/art/window-seat.webp", width: 1600, height: 2000, blur: "data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoNABAAAsBMJZwAAp1TY5OmAAD++25hckprMvzQ3a8XjqfAOj9tRPmEAAA=" },
];

const FEATURED_ORDER = ["fridge", "restroom", "elevator"];
export const featuredRenders = FEATURED_ORDER.map((slug) => renders.find((r) => r.slug === slug)!).filter((r) => r?.featured);

export const artstationUrl = "https://www.artstation.com/nabaskar";
