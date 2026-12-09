import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, effect, inject, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import * as L from 'leaflet';
import { CatalogoCulturasService } from '../catalogo-culturas.service';
import type { AreaUniRV } from '../catalogo-culturas.service';
import type { ColetaCenario } from '../coleta-dados-component/coleta-dados.model';
import { CenariosAnaliticosService } from '../cenarios-analiticos-component/cenarios-analiticos.service';

@Component({
  standalone: true, imports: [DecimalPipe], selector: 'app-mapa-coleta-component', templateUrl: './mapa-coleta-component.html', styleUrl: './mapa-coleta-component.scss' })
export class MapaColetaComponent implements AfterViewInit, OnDestroy {
  readonly coleta = input.required<ColetaCenario>();
  readonly cenarioId = input.required<string>();
  readonly talhaoSelecionado = input.required<number>();
  readonly dadosAlterados = input(false);
  readonly coletaMovida = output<ColetaCenario>();
  readonly selecionarTalhao = output<number>();
  @ViewChild('mapContainer') private mapContainer?: ElementRef<HTMLDivElement>;

  protected readonly areas = signal<AreaUniRV[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroMovimento = signal<string | null>(null);
  protected readonly modoMover = signal(true);
  protected readonly movendo = signal(false);
  protected readonly camadaMapa = signal<'satelite' | 'ruas'>('satelite');
  private readonly catalogo = inject(CatalogoCulturasService);
  private readonly api = inject(CenariosAnaliticosService);
  private map?: L.Map;
  private imagery?: L.TileLayer;
  private labels?: L.TileLayer;
  private streets?: L.TileLayer;
  private markers?: L.LayerGroup;
  private primeiroAjuste = true;
  private talhaoAnterior?: number;

  constructor() {
    effect(() => {
      const areas = this.areas();
      const coleta = this.coleta();
      const selecionado = this.talhaoSelecionado();
      if (this.map && (areas.length > 0 || coleta.talhoes.length > 0)) {
        this.desenhar(areas, coleta, selecionado);
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.mapContainer) return;
    this.map = L.map(this.mapContainer.nativeElement, { center: [-17.78, -50.98], zoom: 11, scrollWheelZoom: false });
    this.map.createPane('esriLabels');
    this.map.getPane('esriLabels')!.style.zIndex = '650';
    this.map.getPane('esriLabels')!.style.pointerEvents = 'none';
    this.imagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles © Esri — Sources: Esri, Maxar, Earthstar Geographics',
    }).addTo(this.map);
    this.labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      pane: 'esriLabels',
      attribution: 'Labels © Esri',
    }).addTo(this.map);
    this.streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    });
    this.markers = L.layerGroup().addTo(this.map);
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      if (this.modoMover()) this.moverTalhaoAtualParaPonto(event.latlng);
    });
    setTimeout(() => this.map?.invalidateSize(), 0);

    this.catalogo.listarAreasUnirv().subscribe({
      next: (areas) => {
        this.areas.set(areas.filter((area) => Number.isFinite(area.latitude) && Number.isFinite(area.longitude)));
        this.carregando.set(false);
        setTimeout(() => this.map?.invalidateSize(), 0);
      },
      error: (erro: { error?: { message?: string } }) => {
        this.carregando.set(false);
        this.erro.set(erro.error?.message ?? 'Não foi possível carregar as áreas experimentais.');
      },
    });
  }

  ngOnDestroy(): void {
    this.imagery?.remove();
    this.labels?.remove();
    this.streets?.remove();
    this.map?.remove();
  }

  protected talhoesNaArea(areaId: string): number {
    return this.coleta().talhoes.filter((talhao) => talhao.areaExperimentalId === areaId).length;
  }

  protected areaAlocada(id: string): boolean {
    return this.coleta().talhoes.find((talhao) => talhao.numero === this.talhaoSelecionado())?.areaExperimentalId === id;
  }

  protected focarArea(area: AreaUniRV): void {
    this.map?.setView([area.latitude, area.longitude], 16, { animate: true });
  }

  protected alternarModoMover(): void { this.modoMover.update((ativo) => !ativo); }

  protected alternarCamada(camada: 'satelite' | 'ruas'): void {
    this.camadaMapa.set(camada);
    if (camada === 'ruas') {
      this.imagery?.remove();
      this.labels?.remove();
      this.streets?.addTo(this.map!);
    } else {
      this.streets?.remove();
      this.imagery?.addTo(this.map!);
      this.labels?.addTo(this.map!);
    }
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  protected moverTalhaoAtualParaArea(area: AreaUniRV): void {
    this.moverTalhaoAtualParaPonto(L.latLng(area.latitude, area.longitude));
  }

  protected moverTalhaoAtualParaPonto(ponto: L.LatLng): void {
    if (this.movendo()) return;
    const talhaoNumero = this.talhaoSelecionado();
    this.movendo.set(true);
    this.erroMovimento.set(null);
    const mover = () => this.api.moverTalhao(this.cenarioId(), talhaoNumero, ponto.lat, ponto.lng).subscribe({
      next: (atualizada) => {
        this.movendo.set(false);
        this.coletaMovida.emit(atualizada);
        this.map?.setView([ponto.lat, ponto.lng], 16, { animate: true });
      },
      error: (erro: { error?: { message?: string } }) => {
        this.movendo.set(false);
        this.erroMovimento.set(erro.error?.message ?? 'Não foi possível mover o talhão.');
      },
    });

    if (this.dadosAlterados()) {
      this.api.salvarColeta(this.cenarioId(), this.coleta()).subscribe({
        next: () => mover(),
        error: (erro: { error?: { message?: string } }) => {
          this.movendo.set(false);
          this.erroMovimento.set(erro.error?.message ?? 'Salve as alterações da coleta e tente mover novamente.');
        },
      });
    } else {
      mover();
    }
  }

  protected enquadrarTalhaoAtual(): void {
    const talhao = this.coleta().talhoes.find((item) => item.numero === this.talhaoSelecionado());
    if (!talhao) return;
    const pontos = this.coordenadasTalhao(talhao);
    if (pontos.length) this.map?.fitBounds(L.latLngBounds(pontos), { padding: [32, 32], maxZoom: 17 });
    else {
      const area = this.areas().find((item) => item.id === talhao.areaExperimentalId);
      if (area) this.focarArea(area);
      else this.map?.setView([-17.78, -50.98], 11);
    }
  }

  protected enquadrarTodosTalhoes(): void {
    const pontos = this.coleta().talhoes.flatMap((talhao) => this.coordenadasTalhao(talhao));
    if (pontos.length) this.map?.fitBounds(L.latLngBounds(pontos), { padding: [36, 36], maxZoom: 16 });
    else this.enquadrarAreas();
  }

  protected enquadrarAreas(): void {
    const points = this.areas().map((area) => L.latLng(area.latitude, area.longitude));
    if (points.length) this.map?.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 13 });
  }

  private desenhar(areas: AreaUniRV[], coleta: ColetaCenario, selecionado: number): void {
    if (!this.map || !this.markers) return;
    this.markers.clearLayers();
    for (const area of areas) {
      L.circleMarker([area.latitude, area.longitude], { radius: 8, color: '#fff8df', weight: 2, fillColor: '#a4773e', fillOpacity: 0.95 })
        .bindTooltip(area.nomeEstacao, { direction: 'top' }).addTo(this.markers);
    }
    for (const talhao of coleta.talhoes) {
      for (const ponto of talhao.pontos) {
        if (ponto.latitude === null || ponto.longitude === null) continue;
        const latLng: L.LatLngExpression = [ponto.latitude, ponto.longitude];
        L.circleMarker(latLng, {
          radius: talhao.numero === selecionado ? 6 : 4,
          color: talhao.numero === selecionado ? '#ffffff' : '#20251f',
          weight: talhao.numero === selecionado ? 2 : 1,
          fillColor: talhao.numero === selecionado ? '#6e8b54' : '#e6c77e',
          fillOpacity: 0.95,
        }).bindTooltip(`Talhão ${talhao.numero} · A${ponto.numero}`).on('click', () => this.selecionarTalhao.emit(talhao.numero)).addTo(this.markers);
      }
    }
    if (this.primeiroAjuste) {
      this.primeiroAjuste = false;
      this.enquadrarTalhaoAtual();
    } else if (this.talhaoAnterior !== undefined && this.talhaoAnterior !== selecionado) {
      setTimeout(() => this.enquadrarTalhaoAtual(), 0);
    }
    this.talhaoAnterior = selecionado;
  }

  private coordenadasTalhao(talhao: ColetaCenario['talhoes'][number]): L.LatLngExpression[] {
    return talhao.pontos
      .filter((ponto) => ponto.latitude !== null && ponto.longitude !== null)
      .map((ponto) => [ponto.latitude!, ponto.longitude!] as L.LatLngExpression);
  }
}
