CREATE TABLE IF NOT EXISTS public.coletas_cenarios (
    cenario_id text PRIMARY KEY REFERENCES public.cenarios_analiticos(id) ON DELETE CASCADE,
    dados jsonb NOT NULL,
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coletas_cenarios ENABLE ROW LEVEL SECURITY;
