import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import Vacinacao from "./Vacinacao";

type Aba = "agenda" | "medicamentos" | "vacinacao";

type Evento = {
    id: number;
    titulo: string;
    tipo: "consulta" | "exame" | "lembrete";
    data_evento: string;
    horario: string | null;
    profissional: string | null;
    local: string | null;
    observacoes: string | null;
    concluido: boolean;
};

type Medicamento = {
    id: number;
    nome: string;
    dosagem: string | null;
    instrucoes: string | null;
    data_inicio: string | null;
    data_fim: string | null;
    ativo: boolean;
    medicamento_horarios: Array<{ id: number; horario: string }>;
};

type Props = {
    session: Session;
};

function Saude({ session }: Props) {
    const [aba, setAba] = useState<Aba>("agenda");
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
    const [mensagem, setMensagem] = useState("");

    const [eventoEditando, setEventoEditando] = useState<Evento | null>(null);
    const [titulo, setTitulo] = useState("");
    const [tipo, setTipo] = useState<Evento["tipo"]>("consulta");
    const [dataEvento, setDataEvento] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [horarioEvento, setHorarioEvento] = useState("");
    const [profissionalEvento, setProfissionalEvento] = useState("");
    const [localEvento, setLocalEvento] = useState("");
    const [observacoesEvento, setObservacoesEvento] = useState("");

    const [medicamentoEditando, setMedicamentoEditando] =
        useState<Medicamento | null>(null);
    const [nomeMedicamento, setNomeMedicamento] = useState("");
    const [dosagem, setDosagem] = useState("");
    const [instrucoes, setInstrucoes] = useState("");
    const [inicio, setInicio] = useState("");
    const [fim, setFim] = useState("");
    const [horarios, setHorarios] = useState("");

    useEffect(() => {
        void carregarEventos();
        void carregarMedicamentos();
    }, []);

    async function carregarEventos() {
        const { data } = await supabase
            .from("consultas")
            .select("*")
            .order("data_evento", { ascending: true })
            .order("horario", { ascending: true });

        setEventos(data ?? []);
    }

    async function carregarMedicamentos() {
        const { data } = await supabase
            .from("medicamentos")
            .select(
                "id, nome, dosagem, instrucoes, data_inicio, data_fim, ativo, medicamento_horarios(id, horario)"
            )
            .order("ativo", { ascending: false })
            .order("nome", { ascending: true });

        setMedicamentos((data ?? []) as Medicamento[]);
    }

    function limparFormularioEvento() {
        setEventoEditando(null);
        setTitulo("");
        setTipo("consulta");
        setDataEvento(new Date().toISOString().slice(0, 10));
        setHorarioEvento("");
        setProfissionalEvento("");
        setLocalEvento("");
        setObservacoesEvento("");
    }

    function prepararEdicaoEvento(item: Evento) {
        setEventoEditando(item);
        setTitulo(item.titulo);
        setTipo(item.tipo);
        setDataEvento(item.data_evento);
        setHorarioEvento(item.horario?.slice(0, 5) ?? "");
        setProfissionalEvento(item.profissional ?? "");
        setLocalEvento(item.local ?? "");
        setObservacoesEvento(item.observacoes ?? "");
        setMensagem("Você está editando este evento.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function salvarEvento(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagem("");

        const dadosEvento = {
            titulo,
            tipo,
            data_evento: dataEvento,
            horario: horarioEvento || null,
            profissional: profissionalEvento || null,
            local: localEvento || null,
            observacoes: observacoesEvento || null,
        };

        if (eventoEditando) {
            const { error } = await supabase
                .from("consultas")
                .update(dadosEvento)
                .eq("id", eventoEditando.id);

            if (error) {
                setMensagem("Não foi possível atualizar o evento.");
                return;
            }

            limparFormularioEvento();
            setMensagem("Evento atualizado.");
            await carregarEventos();
            return;
        }

        const { error } = await supabase.from("consultas").insert({
            ...dadosEvento,
            criado_por: session.user.id,
        });

        if (error) {
            setMensagem("Não foi possível adicionar o evento.");
            return;
        }

        limparFormularioEvento();
        setMensagem("Evento adicionado à agenda.");
        await carregarEventos();
    }

    async function concluirEvento(item: Evento) {
        const { error } = await supabase
            .from("consultas")
            .update({ concluido: !item.concluido })
            .eq("id", item.id);

        if (error) {
            setMensagem("Não foi possível alterar este evento.");
            return;
        }

        setMensagem(
            item.concluido
                ? "Evento marcado como pendente novamente."
                : "Evento marcado como concluído."
        );

        await carregarEventos();
    }

    async function excluirEvento(item: Evento) {
        const confirmar = window.confirm(
            `Excluir "${item.titulo}" da agenda? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        const { error } = await supabase
            .from("consultas")
            .delete()
            .eq("id", item.id);

        if (error) {
            setMensagem("Não foi possível excluir o evento.");
            return;
        }

        if (eventoEditando?.id === item.id) {
            limparFormularioEvento();
        }

        setMensagem("Evento excluído da agenda.");
        await carregarEventos();
    }

    function limparFormularioMedicamento() {
        setMedicamentoEditando(null);
        setNomeMedicamento("");
        setDosagem("");
        setInstrucoes("");
        setInicio("");
        setFim("");
        setHorarios("");
    }

    function prepararEdicaoMedicamento(item: Medicamento) {
        setMedicamentoEditando(item);
        setNomeMedicamento(item.nome);
        setDosagem(item.dosagem ?? "");
        setInstrucoes(item.instrucoes ?? "");
        setInicio(item.data_inicio ?? "");
        setFim(item.data_fim ?? "");
        setHorarios(
            item.medicamento_horarios
                .map((horario) => horario.horario.slice(0, 5))
                .join(", ")
        );
        setMensagem("Você está editando este medicamento.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function obterListaHorarios() {
        return horarios
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
    }

    async function salvarMedicamento(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagem("");

        const dadosMedicamento = {
            nome: nomeMedicamento,
            dosagem: dosagem || null,
            instrucoes: instrucoes || null,
            data_inicio: inicio || null,
            data_fim: fim || null,
        };

        const listaHorarios = obterListaHorarios();

        if (medicamentoEditando) {
            const { error: erroMedicamento } = await supabase
                .from("medicamentos")
                .update(dadosMedicamento)
                .eq("id", medicamentoEditando.id);

            if (erroMedicamento) {
                setMensagem("Não foi possível atualizar o medicamento.");
                return;
            }

            const { error: erroExcluirHorarios } = await supabase
                .from("medicamento_horarios")
                .delete()
                .eq("medicamento_id", medicamentoEditando.id);

            if (erroExcluirHorarios) {
                setMensagem(
                    "Medicamento atualizado, mas não foi possível atualizar os horários."
                );
                await carregarMedicamentos();
                return;
            }

            if (listaHorarios.length > 0) {
                const { error: erroHorarios } = await supabase
                    .from("medicamento_horarios")
                    .insert(
                        listaHorarios.map((horario) => ({
                            medicamento_id: medicamentoEditando.id,
                            horario,
                        }))
                    );

                if (erroHorarios) {
                    setMensagem(
                        "Medicamento atualizado, mas não foi possível salvar os novos horários."
                    );
                    await carregarMedicamentos();
                    return;
                }
            }

            limparFormularioMedicamento();
            setMensagem("Medicamento atualizado.");
            await carregarMedicamentos();
            return;
        }

        const { data: medicamento, error } = await supabase
            .from("medicamentos")
            .insert({
                ...dadosMedicamento,
                criado_por: session.user.id,
            })
            .select("id")
            .single();

        if (error || !medicamento) {
            setMensagem("Não foi possível adicionar o medicamento.");
            return;
        }

        if (listaHorarios.length > 0) {
            const { error: erroHorarios } = await supabase
                .from("medicamento_horarios")
                .insert(
                    listaHorarios.map((horario) => ({
                        medicamento_id: medicamento.id,
                        horario,
                    }))
                );

            if (erroHorarios) {
                setMensagem(
                    "Medicamento adicionado, mas os horários não puderam ser salvos."
                );
                await carregarMedicamentos();
                return;
            }
        }

        limparFormularioMedicamento();
        setMensagem("Medicamento adicionado.");
        await carregarMedicamentos();
    }

    async function alterarMedicamento(item: Medicamento) {
        const { error } = await supabase
            .from("medicamentos")
            .update({ ativo: !item.ativo })
            .eq("id", item.id);

        if (error) {
            setMensagem("Não foi possível alterar este medicamento.");
            return;
        }

        setMensagem(
            item.ativo
                ? "Medicamento marcado como encerrado."
                : "Medicamento reativado."
        );

        await carregarMedicamentos();
    }

    async function excluirMedicamento(item: Medicamento) {
        const confirmar = window.confirm(
            `Excluir "${item.nome}" e todos os horários dele? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        const { error: erroHorarios } = await supabase
            .from("medicamento_horarios")
            .delete()
            .eq("medicamento_id", item.id);

        if (erroHorarios) {
            setMensagem("Não foi possível excluir os horários deste medicamento.");
            return;
        }

        const { error: erroMedicamento } = await supabase
            .from("medicamentos")
            .delete()
            .eq("id", item.id);

        if (erroMedicamento) {
            setMensagem("Não foi possível excluir o medicamento.");
            return;
        }

        if (medicamentoEditando?.id === item.id) {
            limparFormularioMedicamento();
        }

        setMensagem("Medicamento e horários excluídos.");
        await carregarMedicamentos();
    }

    function dataFormatada(data: string) {
        return new Intl.DateTimeFormat("pt-BR").format(
            new Date(`${data}T12:00:00`)
        );
    }

    return (
        <div className="pagina-saude">
            <p className="sobretitulo">SAÚDE</p>
            <h1>Cuidados da gestação</h1>
            <p className="texto-introducao">
                Tudo o que ajuda a cuidar da mamãe e da Jade, reunido em um só
                lugar.
            </p>

            <div className="abas-saude">
                <button
                    type="button"
                    className={aba === "agenda" ? "aba-ativa" : ""}
                    onClick={() => setAba("agenda")}
                >
                    Agenda
                </button>

                <button
                    type="button"
                    className={aba === "medicamentos" ? "aba-ativa" : ""}
                    onClick={() => setAba("medicamentos")}
                >
                    Medicamentos
                </button>

                <button
                    type="button"
                    className={aba === "vacinacao" ? "aba-ativa" : ""}
                    onClick={() => setAba("vacinacao")}
                >
                    Vacinação
                </button>
            </div>

            {aba === "agenda" ? (
                <>
                    <form className="formulario-diario" onSubmit={salvarEvento}>
                        <h2>
                            {eventoEditando
                                ? "Editar compromisso"
                                : "Novo compromisso"}
                        </h2>

                        <label htmlFor="titulo-evento">
                            O que precisa acontecer?
                        </label>
                        <input
                            id="titulo-evento"
                            value={titulo}
                            onChange={(e) => setTitulo(e.target.value)}
                            placeholder="Ex.: Ultrassom morfológico"
                            required
                        />

                        <label htmlFor="tipo-evento">Tipo</label>
                        <select
                            id="tipo-evento"
                            value={tipo}
                            onChange={(e) =>
                                setTipo(e.target.value as Evento["tipo"])
                            }
                        >
                            <option value="consulta">Consulta</option>
                            <option value="exame">Exame</option>
                            <option value="lembrete">Lembrete</option>
                        </select>

                        <label htmlFor="data-evento">Data</label>
                        <input
                            id="data-evento"
                            type="date"
                            value={dataEvento}
                            onChange={(e) => setDataEvento(e.target.value)}
                            required
                        />

                        <label htmlFor="hora-evento">Horário</label>
                        <input
                            id="hora-evento"
                            type="time"
                            value={horarioEvento}
                            onChange={(e) => setHorarioEvento(e.target.value)}
                        />

                        <label htmlFor="profissional-evento">
                            Profissional ou responsável
                        </label>
                        <input
                            id="profissional-evento"
                            value={profissionalEvento}
                            onChange={(e) =>
                                setProfissionalEvento(e.target.value)
                            }
                            placeholder="Ex.: Dra. Ana"
                        />

                        <label htmlFor="local-evento">Local</label>
                        <input
                            id="local-evento"
                            value={localEvento}
                            onChange={(e) => setLocalEvento(e.target.value)}
                            placeholder="Ex.: Clínica da mamãe"
                        />

                        <label htmlFor="observacoes-evento">Observações</label>
                        <textarea
                            id="observacoes-evento"
                            value={observacoesEvento}
                            onChange={(e) =>
                                setObservacoesEvento(e.target.value)
                            }
                            placeholder="Algo importante para lembrar?"
                            rows={4}
                        />

                        <div className="acoes-formulario">
                            <button className="botao-principal">
                                {eventoEditando
                                    ? "Salvar alterações"
                                    : "Adicionar à agenda"}
                            </button>

                            {eventoEditando && (
                                <button
                                    type="button"
                                    className="botao-secundario"
                                    onClick={limparFormularioEvento}
                                >
                                    Cancelar edição
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="lista-memorias">
                        <h2>Próximos cuidados</h2>

                        {eventos.length === 0 ? (
                            <p>Nenhum compromisso registrado por enquanto.</p>
                        ) : (
                            eventos.map((item) => (
                                <article className="evento-saude" key={item.id}>
                                    <div>
                                        <p>
                                            {item.tipo} ·{" "}
                                            {dataFormatada(item.data_evento)}
                                            {item.horario
                                                ? ` · ${item.horario.slice(0, 5)}`
                                                : ""}
                                        </p>

                                        <h3>{item.titulo}</h3>

                                        {item.profissional && (
                                            <span>
                                                Responsável: {item.profissional}
                                            </span>
                                        )}

                                        {item.local && (
                                            <span>Local: {item.local}</span>
                                        )}

                                        {item.observacoes && (
                                            <span>{item.observacoes}</span>
                                        )}
                                    </div>

                                    <div className="acoes-registro">
                                        <button
                                            type="button"
                                            className="botao-editar"
                                            onClick={() =>
                                                prepararEdicaoEvento(item)
                                            }
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            className="botao-concluir"
                                            onClick={() => concluirEvento(item)}
                                        >
                                            {item.concluido
                                                ? "Reabrir"
                                                : "Concluir"}
                                        </button>

                                        <button
                                            type="button"
                                            className="botao-excluir"
                                            onClick={() => excluirEvento(item)}
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </>
            ) : aba === "medicamentos" ? (
                <>
                    <form
                        className="formulario-diario"
                        onSubmit={salvarMedicamento}
                    >
                        <h2>
                            {medicamentoEditando
                                ? "Editar medicamento"
                                : "Adicionar medicamento"}
                        </h2>

                        <label htmlFor="nome-medicamento">Medicamento</label>
                        <input
                            id="nome-medicamento"
                            value={nomeMedicamento}
                            onChange={(e) => setNomeMedicamento(e.target.value)}
                            placeholder="Ex.: Ácido fólico"
                            required
                        />

                        <label htmlFor="dosagem">Dosagem</label>
                        <input
                            id="dosagem"
                            value={dosagem}
                            onChange={(e) => setDosagem(e.target.value)}
                            placeholder="Ex.: 1 comprimido"
                        />

                        <label htmlFor="horarios">Horários</label>
                        <input
                            id="horarios"
                            value={horarios}
                            onChange={(e) => setHorarios(e.target.value)}
                            placeholder="Ex.: 08:00, 20:00"
                        />

                        <label htmlFor="inicio">Início do uso</label>
                        <input
                            id="inicio"
                            type="date"
                            value={inicio}
                            onChange={(e) => setInicio(e.target.value)}
                        />

                        <label htmlFor="fim">Fim do uso</label>
                        <input
                            id="fim"
                            type="date"
                            value={fim}
                            onChange={(e) => setFim(e.target.value)}
                        />

                        <label htmlFor="instrucoes">Instruções</label>
                        <textarea
                            id="instrucoes"
                            value={instrucoes}
                            onChange={(e) => setInstrucoes(e.target.value)}
                            placeholder="Ex.: Tomar após o café da manhã."
                            rows={4}
                        />

                        <div className="acoes-formulario">
                            <button className="botao-principal">
                                {medicamentoEditando
                                    ? "Salvar alterações"
                                    : "Adicionar medicamento"}
                            </button>

                            {medicamentoEditando && (
                                <button
                                    type="button"
                                    className="botao-secundario"
                                    onClick={limparFormularioMedicamento}
                                >
                                    Cancelar edição
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="lista-memorias">
                        <h2>Medicamentos</h2>

                        {medicamentos.length === 0 ? (
                            <p>Nenhum medicamento registrado.</p>
                        ) : (
                            medicamentos.map((item) => (
                                <article className="evento-saude" key={item.id}>
                                    <div>
                                        <p>
                                            {item.ativo
                                                ? "EM USO"
                                                : "ENCERRADO"}
                                        </p>
                                        <h3>{item.nome}</h3>

                                        {item.dosagem && (
                                            <span>{item.dosagem}</span>
                                        )}

                                        {item.instrucoes && (
                                            <span>{item.instrucoes}</span>
                                        )}

                                        {item.data_inicio && (
                                            <span>
                                                Início:{" "}
                                                {dataFormatada(item.data_inicio)}
                                            </span>
                                        )}

                                        {item.data_fim && (
                                            <span>
                                                Fim:{" "}
                                                {dataFormatada(item.data_fim)}
                                            </span>
                                        )}

                                        {item.medicamento_horarios.length > 0 && (
                                            <span>
                                                Horários:{" "}
                                                {item.medicamento_horarios
                                                    .map((horario) =>
                                                        horario.horario.slice(0, 5)
                                                    )
                                                    .join(" · ")}
                                            </span>
                                        )}
                                    </div>

                                    <div className="acoes-registro">
                                        <button
                                            type="button"
                                            className="botao-editar"
                                            onClick={() =>
                                                prepararEdicaoMedicamento(item)
                                            }
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            className="botao-concluir"
                                            onClick={() =>
                                                alterarMedicamento(item)
                                            }
                                        >
                                            {item.ativo
                                                ? "Encerrar"
                                                : "Reativar"}
                                        </button>

                                        <button
                                            type="button"
                                            className="botao-excluir"
                                            onClick={() =>
                                                excluirMedicamento(item)
                                            }
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </>
            ) : (
                <Vacinacao session={session} />
            )}

            {mensagem && <p className="mensagem-diario">{mensagem}</p>}
        </div>
    );
}

export default Saude;