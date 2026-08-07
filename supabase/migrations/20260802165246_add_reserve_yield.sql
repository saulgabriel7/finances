alter table public.reservas
  add column instituicao text not null default 'Outra instituição',
  add column tipo_rendimento text not null default 'sem_rendimento',
  add column taxa_rendimento numeric(10, 4) not null default 0,
  add column taxa_cdi_anual numeric(10, 4);

alter table public.reservas
  add constraint reservas_tipo_rendimento_check
    check (tipo_rendimento in ('sem_rendimento', 'mensal', 'anual', 'percentual_cdi')),
  add constraint reservas_taxa_rendimento_check
    check (taxa_rendimento >= 0 and taxa_rendimento <= 10000),
  add constraint reservas_taxa_cdi_anual_check
    check (taxa_cdi_anual is null or (taxa_cdi_anual >= 0 and taxa_cdi_anual <= 1000));

comment on column public.reservas.instituicao is
  'Banco ou instituição onde a reserva está mantida.';
comment on column public.reservas.tipo_rendimento is
  'Forma de rentabilidade: sem_rendimento, mensal, anual ou percentual_cdi.';
comment on column public.reservas.taxa_rendimento is
  'Taxa informada pelo usuário. Para percentual_cdi, representa o percentual do CDI.';
comment on column public.reservas.taxa_cdi_anual is
  'CDI anual de referência informado pelo usuário, usado somente em percentual_cdi.';
