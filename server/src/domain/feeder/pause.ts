import { ErroDeDominio } from "../shared/erro-de-dominio.js";
import { isRealDay } from "../shared/local-time.js";

// A pausa da agenda (D19, glossário: Pausa). Vale até o fim de um dia, no fuso do comedouro,
// ou até alguém religar (`until` null). Só a agenda para: o "servir agora" continua,
// porque é um pedido de quem está olhando.
export class Pause {
  private constructor(readonly until: string | null) {}

  // `today` é o dia de hoje no fuso do comedouro ("2026-11-10"). A pausa vai até hoje ou depois.
  static create(until: string | null, today: string): Pause {
    if (until !== null && (!isRealDay(until) || until < today)) {
      throw new ErroDeDominio(
        "pausa_invalida",
        `a pausa vai até hoje (${today}) ou um dia depois; recebido: "${until}"`,
      );
    }
    return new Pause(until);
  }

  // Para o repositório: uma pausa salva que já passou continua salva, só não vale mais.
  static restore(until: string | null): Pause {
    return new Pause(until);
  }

  // O texto "AAAA-MM-DD" compara na ordem das datas.
  activeOn(day: string): boolean {
    return this.until === null || day <= this.until;
  }
}
