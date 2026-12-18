// A API guarda o CNPJ sem pontuação; a tela mostra 11.222.333/0001-81. Vale
// também para o formato alfanumérico. Os dígitos quem confere é a API.
export function formatCnpj(cnpj: string): string {
  return cnpj.replace(
    /^(\w{2})(\w{3})(\w{3})(\w{4})(\w{2})$/,
    '$1.$2.$3/$4-$5',
  );
}
