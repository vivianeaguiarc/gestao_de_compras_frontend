type AuthHeadingProps = {
  title: string;
  description: string;
};

// Título das telas de autenticação, alinhado à esquerda como o formulário.
export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className="mb-8 flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
