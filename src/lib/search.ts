// Minúsculas e sem acentos, para "acucar" encontrar "Açúcar".
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

// Verdadeiro quando os textos só diferem em maiúsculas, acentos ou espaços.
export function isSameText(a: string, b: string): boolean {
  const clean = (text: string) => normalize(text).trim().replace(/\s+/g, ' ');
  return clean(a) === clean(b);
}

// Verdadeiro quando o texto contém todas as palavras da busca, em qualquer
// ordem. Busca vazia encontra tudo.
export function matchesSearch(text: string, search: string): boolean {
  const target = normalize(text);

  return normalize(search)
    .split(/\s+/)
    .every((word) => target.includes(word));
}
