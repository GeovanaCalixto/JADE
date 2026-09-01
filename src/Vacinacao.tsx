import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Anexo = {
    id: number;
    arquivo_path: string;
    nome_arquivo: string;
    url: string;
};

type Vacinacao = {
    id: number;
    nome: string;
    dose: string | null;
    data_prevista: string | null;
    data_aplicada: string | null;
    local: string | null;
    observacoes: string | null;
    anexos: Anexo[];
};

type Props = {
    session: Session;
};

function Vacinacao({ session }: Props) {
    const [vacinas, setVacinas] = useState<Vacinacao[]>([]);
    const [vacinaEditando, setVacinaEditando] =
        useState<Vacinacao | null>(null);

    const [nome, setNome] = useState("");
    const [dose, setDose] = useState("");
    const [dataPrevista, setDataPrevista] = useState("");
    const [dataAplicada, setDataAplicada] = useState("");
    const [local, setLocal] = useState("");
    const [observacoes, setObservacoes] = useState("");
    const [arquivo, setArquivo] = useState<File | null>(null);
    const [chaveArquivo, setChaveArquivo] = useState(0);

    const [carregando, setCarregando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState("");

    useEffect(() => {
        void carregarVacinas();
    }, []);

    async function carregarVacinas() {
        setCarregando(true);

        const { data: registros, error: erroVacinas } = await supabase
            .from("vacinacoes")
            .select(
                "id, nome, dose, data_prevista, data_aplicada, local, observacoes"
            )
            .order("data_prevista", { ascending: true });

        const { data: anexos, error: erroAnexos } = await supabase
            .from("anexos_saude")
            .select("id, registro_id, arquivo_path, nome_arquivo")
            .eq("categoria", "vacinacao");

        setCarregando(false);

        if (erroVacinas || erroAnexos) {
            setMensagem("Não foi possível carregar a vacinação agora.");
            return;
        }

        const vacinasComAnexos = await Promise.all(
            (registros ?? []).map(async (vacina) => {
                const anexosDaVacina = (anexos ?? []).filter(
                    (anexo) => anexo.registro_id === vacina.id
                );

                const anexosComLink = await Promise.all(
                    anexosDaVacina.map(async (anexo) => {
                        const { data: link } = await supabase.storage
                            .from("saude-anexos")
                            .createSignedUrl(anexo.arquivo_path, 60 * 60);

                        return {
                            id: anexo.id,
                            arquivo_path: anexo.arquivo_path,
                            nome_arquivo: anexo.nome_arquivo,
                            url: link?.signedUrl ?? "",
                        };
                    })
                );

                return {
                    ...vacina,
                    anexos: anexosComLink,
                };
            })
        );

        setVacinas(vacinasComAnexos);
    }

    function limparFormulario() {
        setVacinaEditando(null);
        setNome("");
        setDose("");
        setDataPrevista("");
        setDataAplicada("");
        setLocal("");
        setObservacoes("");
        setArquivo(null);
        setChaveArquivo((valor) => valor + 1);
    }

    function prepararEdicao(vacina: Vacinacao) {
        setVacinaEditando(vacina);
        setNome(vacina.nome);
        setDose(vacina.dose ?? "");
        setDataPrevista(vacina.data_prevista ?? "");
        setDataAplicada(vacina.data_aplicada ?? "");
        setLocal(vacina.local ?? "");
        setObservacoes(vacina.observacoes ?? "");
        setArquivo(null);
        setChaveArquivo((valor) => valor + 1);
        setMensagem("Você está editando esta vacina.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function selecionarArquivo(evento: React.ChangeEvent<HTMLInputElement>) {
        const arquivoSelecionado = evento.target.files?.[0] ?? null;

        if (
            arquivoSelecionado &&
            arquivoSelecionado.size > 10 * 1024 * 1024
        ) {
            setMensagem("O anexo deve ter no máximo 10 MB.");
            return;
        }

        setArquivo(arquivoSelecionado);
    }

    async function enviarAnexo(vacinacaoId: number) {
        if (!arquivo) {
            return false;
        }

        const nomeSeguro = arquivo.name.replace(/[^\w.-]/g, "-");
        const caminho = `${session.user.id}/${Date.now()}-${nomeSeguro}`;

        const { error: erroUpload } = await supabase.storage
            .from("saude-anexos")
            .upload(caminho, arquivo);

        if (erroUpload) {
            return true;
        }

        const { error: erroAnexo } = await supabase
            .from("anexos_saude")
            .insert({
                criado_por: session.user.id,
                categoria: "vacinacao",
                registro_id: vacinacaoId,
                arquivo_path: caminho,
                nome_arquivo: arquivo.name,
            });

        if (erroAnexo) {
            await supabase.storage.from("saude-anexos").remove([caminho]);
            return true;
        }

        return false;
    }

    async function salvarVacina(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagem("");
        setSalvando(true);

        const dadosVacina = {
            nome,
            dose: dose || null,
            data_prevista: dataPrevista || null,
            data_aplicada: dataAplicada || null,
            local: local || null,
            observacoes: observacoes || null,
        };

        if (vacinaEditando) {
            const { error } = await supabase
                .from("vacinacoes")
                .update(dadosVacina)
                .eq("id", vacinaEditando.id);

            if (error) {
                setSalvando(false);
                setMensagem("Não foi possível atualizar esta vacina.");
                return;
            }

            const houveErroNoAnexo = await enviarAnexo(vacinaEditando.id);

            setSalvando(false);
            limparFormulario();

            setMensagem(
                houveErroNoAnexo
                    ? "Vacina atualizada, mas o novo anexo não pôde ser enviado."
                    : "Vacina atualizada."
            );

            await carregarVacinas();
            return;
        }

        const { data: vacina, error } = await supabase
            .from("vacinacoes")
            .insert({
                ...dadosVacina,
                criado_por: session.user.id,
            })
            .select("id")
            .single();

        if (error || !vacina) {
            setSalvando(false);
            setMensagem("Não foi possível salvar a vacina.");
            return;
        }

        const houveErroNoAnexo = await enviarAnexo(vacina.id);

        setSalvando(false);
        limparFormulario();

        setMensagem(
            houveErroNoAnexo
                ? "Vacina registrada, mas o anexo não pôde ser enviado."
                : "Vacina registrada com sucesso."
        );

        await carregarVacinas();
    }

    async function excluirAnexo(vacina: Vacinacao, anexo: Anexo) {
        const confirmar = window.confirm(
            `Remover o anexo "${anexo.nome_arquivo}"?`
        );

        if (!confirmar) {
            return;
        }

        const { error: erroAnexo } = await supabase
            .from("anexos_saude")
            .delete()
            .eq("id", anexo.id);

        if (erroAnexo) {
            setMensagem("Não foi possível remover este anexo.");
            return;
        }

        const { error: erroArquivo } = await supabase.storage
            .from("saude-anexos")
            .remove([anexo.arquivo_path]);

        if (erroArquivo) {
            setMensagem(
                "O anexo foi removido do registro, mas o arquivo não pôde ser apagado."
            );
        } else {
            setMensagem("Anexo removido.");
        }

        await carregarVacinas();

        if (vacinaEditando?.id === vacina.id) {
            const vacinaAtualizada = vacinas.find(
                (item) => item.id === vacina.id
            );

            if (vacinaAtualizada) {
                setVacinaEditando(vacinaAtualizada);
            }
        }
    }

    async function excluirVacina(vacina: Vacinacao) {
        const confirmar = window.confirm(
            `Excluir a vacina "${vacina.nome}" e todos os anexos dela? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        const { error: erroAnexos } = await supabase
            .from("anexos_saude")
            .delete()
            .eq("categoria", "vacinacao")
            .eq("registro_id", vacina.id);

        if (erroAnexos) {
            setMensagem("Não foi possível excluir os anexos desta vacina.");
            return;
        }

        const { error: erroVacina } = await supabase
            .from("vacinacoes")
            .delete()
            .eq("id", vacina.id);

        if (erroVacina) {
            setMensagem("Não foi possível excluir esta vacina.");
            return;
        }

        const caminhosDosAnexos = vacina.anexos.map(
            (anexo) => anexo.arquivo_path
        );

        if (caminhosDosAnexos.length > 0) {
            const { error: erroArquivos } = await supabase.storage
                .from("saude-anexos")
                .remove(caminhosDosAnexos);

            if (erroArquivos) {
                setMensagem(
                    "A vacina foi excluída, mas alguns anexos não puderam ser apagados."
                );
                await carregarVacinas();
                return;
            }
        }

        if (vacinaEditando?.id === vacina.id) {
            limparFormulario();
        }

        setMensagem("Vacina e anexos excluídos.");
        await carregarVacinas();
    }

    function formatarData(data: string) {
        return new Intl.DateTimeFormat("pt-BR").format(
            new Date(`${data}T12:00:00`)
        );
    }

    return (
        <div>
            <form className="formulario-diario" onSubmit={salvarVacina}>
                <h2>
                    {vacinaEditando
                        ? "Editar vacinação"
                        : "Registrar vacinação"}
                </h2>

                <label htmlFor="vacina">Vacina</label>
                <input
                    id="vacina"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: dTpa"
                    required
                />

                <label htmlFor="dose-vacina">Dose</label>
                <input
                    id="dose-vacina"
                    value={dose}
                    onChange={(e) => setDose(e.target.value)}
                    placeholder="Ex.: 1ª dose"
                />

                <label htmlFor="prevista">Data prevista</label>
                <input
                    id="prevista"
                    type="date"
                    value={dataPrevista}
                    onChange={(e) => setDataPrevista(e.target.value)}
                />

                <label htmlFor="aplicada">Data aplicada</label>
                <input
                    id="aplicada"
                    type="date"
                    value={dataAplicada}
                    onChange={(e) => setDataAplicada(e.target.value)}
                />

                <label htmlFor="local-vacina">Local</label>
                <input
                    id="local-vacina"
                    value={local}
                    onChange={(e) => setLocal(e.target.value)}
                    placeholder="Ex.: Posto de saúde"
                />

                <label htmlFor="observacoes-vacina">Observações</label>
                <textarea
                    id="observacoes-vacina"
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    rows={4}
                />

                <label htmlFor="anexo-vacina">
                    {vacinaEditando
                        ? "Adicionar novo comprovante (opcional)"
                        : "Comprovante, receita ou resultado"}
                </label>
                <input
                    key={chaveArquivo}
                    id="anexo-vacina"
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={selecionarArquivo}
                />

                {vacinaEditando && (
                    <p className="fotos-selecionadas">
                        Para trocar um anexo, adicione o novo e depois remova o
                        antigo na lista abaixo.
                    </p>
                )}

                <div className="acoes-formulario">
                    <button className="botao-principal" disabled={salvando}>
                        {salvando
                            ? "Salvando..."
                            : vacinaEditando
                              ? "Salvar alterações"
                              : "Guardar vacinação"}
                    </button>

                    {vacinaEditando && (
                        <button
                            type="button"
                            className="botao-secundario"
                            onClick={limparFormulario}
                        >
                            Cancelar edição
                        </button>
                    )}
                </div>

                {mensagem && (
                    <p className="mensagem-diario" role="status">
                        {mensagem}
                    </p>
                )}
            </form>

            <div className="lista-memorias">
                <h2>Vacinação</h2>

                {carregando ? (
                    <p>Carregando vacinação...</p>
                ) : vacinas.length === 0 ? (
                    <p>Nenhuma vacina registrada.</p>
                ) : (
                    vacinas.map((vacina) => (
                        <article className="evento-saude" key={vacina.id}>
                            <div>
                                <p>{vacina.dose || "Dose não informada"}</p>
                                <h3>{vacina.nome}</h3>

                                {vacina.data_prevista && (
                                    <span>
                                        Prevista:{" "}
                                        {formatarData(vacina.data_prevista)}
                                    </span>
                                )}

                                {vacina.data_aplicada && (
                                    <span>
                                        Aplicada:{" "}
                                        {formatarData(vacina.data_aplicada)}
                                    </span>
                                )}

                                {vacina.local && <span>{vacina.local}</span>}

                                {vacina.observacoes && (
                                    <span>{vacina.observacoes}</span>
                                )}

                                {vacina.anexos.map((anexo) => (
                                    <div
                                        className="anexo-vacina"
                                        key={anexo.id}
                                    >
                                        {anexo.url ? (
                                            <a
                                                className="link-anexo"
                                                href={anexo.url}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                Abrir anexo: {anexo.nome_arquivo}
                                            </a>
                                        ) : (
                                            <span>
                                                Anexo: {anexo.nome_arquivo}
                                            </span>
                                        )}

                                        <button
                                            type="button"
                                            className="botao-excluir"
                                            onClick={() =>
                                                excluirAnexo(vacina, anexo)
                                            }
                                        >
                                            Remover anexo
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="acoes-registro">
                                <button
                                    type="button"
                                    className="botao-editar"
                                    onClick={() => prepararEdicao(vacina)}
                                >
                                    Editar
                                </button>

                                <button
                                    type="button"
                                    className="botao-excluir"
                                    onClick={() => excluirVacina(vacina)}
                                >
                                    Excluir
                                </button>
                            </div>
                        </article>
                    ))
                )}
            </div>
        </div>
    );
}

export default Vacinacao;