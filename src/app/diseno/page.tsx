import type { Metadata } from "next";
import { AroVivo } from "@/components/marca/aro-vivo";
import { BuscandoFoco } from "@/components/marca/buscando-foco";
import { Cargando } from "@/components/marca/cargando";
import { EnVivo } from "@/components/marca/en-vivo";
import { Esqueleto } from "@/components/marca/esqueleto";
import { Firma } from "@/components/marca/firma";
import { LogoTfl } from "@/components/marca/logo-tfl";
import { GanasteFoto } from "@/components/codigos/ganaste-foto";
import { CarruselVivos } from "@/components/vivos/carrusel-vivos";
import { COLORES } from "@/lib/marca/colores";
import { RepetirApertura } from "./repetir-apertura";
import { EtiquetaCodigo } from "@/components/marca/etiqueta-codigo";
import { EsperaFeria } from "@/components/vivos/espera-feria";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = {
  title: "Muestra de diseño · Tu Feria Live",
  robots: { index: false, follow: false },
};

const colores = [
  ["Fondo", COLORES.fondo],
  ["Berenjena", COLORES.berenjena],
  ["Berenjena clara", COLORES.berenjenaClara],
  ["Lapacho", COLORES.lapacho],
  ["Rosa", COLORES.rosa],
  ["Limón", COLORES.limon],
  ["En vivo", COLORES.vivo],
  ["Éxito", COLORES.exito],
] as const;

export default function DisenoPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-8 p-4">
      <h1 className="text-3xl font-extrabold">Muestra de diseño</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Colores</h2>
        <div className="grid grid-cols-4 gap-3">
          {colores.map(([nombre, color]) => (
            <div key={nombre} className="flex flex-col items-center gap-1 text-center text-xs">
              <div className="size-12 rounded-xl border border-berenjena-clara" style={{ backgroundColor: color }} />
              {nombre}
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Botones</h2>
        <Button>Entrar con Google</Button>
        <Button variant="secondary">Secundario</Button>
        <Button variant="ghost">Discreto</Button>
        <Button variant="limon">Limón</Button>
        <Button variant="vivo">Vivo</Button>
        <Button variant="exito">Éxito</Button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Campo de texto</h2>
        <Input placeholder="Escribí un mensaje o un código…" />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Vivo</h2>
        <div className="flex flex-wrap items-center gap-3">
          <EnVivo />
          <EtiquetaCodigo codigo="rojo" centavos={800000} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Espera del vivo</h2>
        <div className="overflow-hidden rounded-2xl border">
          <EsperaFeria nombre="Mica" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Marca</h2>
        <div className="flex flex-wrap items-center gap-4">
          <LogoTfl tamano={64} />
          <Firma tamano="lg" />
        </div>
        <div className="flex items-center gap-3">
          <AroVivo enVivo tamano={58}>
            <div className="size-full bg-berenjena-clara" />
          </AroVivo>
          <AroVivo enVivo={false} tamano={58}>
            <div className="size-full bg-berenjena-clara" />
          </AroVivo>
        </div>
        <RepetirApertura />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Cargando</h2>
        <Cargando texto="Cargando…" enLinea />
        <div className="flex flex-col gap-2">
          <Esqueleto className="h-16" />
          <Esqueleto className="h-16" />
          <Esqueleto className="h-16" />
        </div>
        <BuscandoFoco texto="Buscando foco…" fotoPath={null} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Ganaste</h2>
        <GanasteFoto fotoPath={null} etiqueta="ROJO" precioCentavos={800000} quieto />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Carrusel</h2>
        <CarruselVivos
          automatico={false}
          claseItem="w-40"
          items={[1, 2, 3].map((n) => (
            <div key={n} className="grid aspect-square place-items-center rounded-2xl bg-berenjena text-sm">
              Puesto {n}
            </div>
          ))}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Tarjeta</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">Texto secundario dentro de una tarjeta.</CardContent>
      </Card>
    </main>
  );
}
