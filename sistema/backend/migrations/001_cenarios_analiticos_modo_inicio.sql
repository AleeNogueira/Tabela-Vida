-- Execute no SQL Editor do Supabase antes de publicar a versão do backend.
ALTER TABLE public.cenarios_analiticos
    ADD COLUMN IF NOT EXISTS modo_inicio text NOT NULL DEFAULT 'planilha_zerada';

ALTER TABLE public.cenarios_analiticos
    DROP CONSTRAINT IF EXISTS cenarios_analiticos_modo_inicio_check;

ALTER TABLE public.cenarios_analiticos
    ADD CONSTRAINT cenarios_analiticos_modo_inicio_check
    CHECK (modo_inicio IN ('experimental', 'planilha_zerada'));
