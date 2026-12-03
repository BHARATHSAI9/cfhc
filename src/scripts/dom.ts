// grabs an element we know is on the page. if the markup and the script ever drift
// apart, this throws an error naming the missing id instead of failing quietly
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`cfhc: expected an element with id "${id}" on the page`);
  return el as T;
}
