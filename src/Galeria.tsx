import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Registro = {
    id: number;
    titulo: string;
    descricao: string | null;
    data_registro: string;
    tipo: "foto" | "ultrassom";
    arquivo_path: string;
    url: string;
};

type Props = {
    session: Session;
};

function Galeria({ session }: Props) {
    const [registros, setRegistros] = useState<Registro[]>([]);
    const [carregando, setCarregando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [excluindoId, setExcluindoId] = useState<number | null>(null);
    const [registroEditando, setRegistroEditando] =
        useState<Registro | null>(null);

    const [titulo, setTitulo] = useState("");
    const [descricao, setDescricao] = useState("");
    const [dataRegistro, setDataRegistro] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [tipo, setTipo] = useState<"foto" | "ultrassom">("foto");
    const [arquivo, setArquivo] = useState<File | null>(null);
    const [chaveArquivo, setChaveArquivo] = useState(0);
    const [mensagem, setMensagem] = useState("");

    useEffect(() => {
        void carregarGaleria();
    }, []);

    async function carregarGaleria() {
        setCarregando(true);

        const { data, error } = await supabase
            .from("galeria")
            .select(
                "id, titulo, descricao, data_registro, tipo, arquivo_path"
            )
            .order("data_registro", { ascending: false });

        setCarregando(false);

        if (error) {
            setMensagem("Não foi possível carregar a galeria agora.");
            return;
        }

        const registrosDoBanco = (data ?? []) as Array<
            Omit<Registro, "url">
        >;

        const itens = await Promise.all(
            registrosDoBanco.map(async (registro) => {
                const { data: link } = await supabase.storage
                    .from("galeria-jade")
                    .createSignedUrl(registro.arquivo_path, 60 * 60);

                return {
                    ...registro,
                    url: link?.signedUrl ?? "",
                };
            })
        );

        setRegistros(itens);
    }

    function limparFormulario() {
        setRegistroEditando(null);
        setTitulo("");
        setDescricao("");
        setDataRegistro(new Date().toISOString().slice(0, 10));
        setTipo("foto");
        setArquivo(null);
        setChaveArquivo((valor) => valor + 1);
    }

    function prepararEdicao(registro: Registro) {
        setRegistroEditando(registro);
        setTitulo(registro.titulo);
        setDescricao(registro.descricao ?? "");
        setDataRegistro(registro.data_registro);
        setTipo(registro.tipo);
        setArquivo(null);
        setChaveArquivo((valor) => valor + 1);
        setMensagem("Você está editando este registro.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function salvarRegistro(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagem("");

        if (!registroEditando && !arquivo) {
            setMensagem("Escolha uma imagem para continuar.");
            return;
        }

        setSalvando(true);

        const dadosRegistro = {
            titulo,
            descricao: descricao || null,
            data_registro: dataRegistro,
            tipo,
        };

        if (registroEditando) {
            let novoCaminho = registroEditando.arquivo_path;
            let imagemFoiTrocada = false;

            if (arquivo) {
                const nomeSeguro = arquivo.name.replace(/[^\w.-]/g, "-");
                novoCaminho = `${session.user.id}/${Date.now()}-${nomeSeguro}`;

                const { error: erroUpload } = await supabase.storage
                    .from("galeria-jade")
                    .upload(novoCaminho, arquivo);

                if (erroUpload) {
                    setSalvando(false);
                    setMensagem("Não foi possível enviar a nova imagem.");
                    return;
                }

                imagemFoiTrocada = true;
            }

            const { error } = await supabase
                .from("galeria")
                .update({
                    ...dadosRegistro,
                    arquivo_path: novoCaminho,
                })
                .eq("id", registroEditando.id);

            if (error) {
                if (imagemFoiTrocada) {
                    await supabase.storage
                        .from("galeria-jade")
                        .remove([novoCaminho]);
                }

                setSalvando(false);
                setMensagem("Não foi possível atualizar este registro.");
                return;
            }

            let avisoImagemAntiga = false;

            if (imagemFoiTrocada) {
                const { error: erroRemocao } = await supabase.storage
                    .from("galeria-jade")
                    .remove([registroEditando.arquivo_path]);

                avisoImagemAntiga = Boolean(erroRemocao);
            }

            setSalvando(false);
            limparFormulario();

            setMensagem(
                avisoImagemAntiga
                    ? "Registro atualizado, mas a imagem anterior não pôde ser removida."
                    : "Registro atualizado com carinho."
            );

            await carregarGaleria();
            return;
        }

        const nomeSeguro = arquivo!.name.replace(/[^\w.-]/g, "-");
        const caminho = `${session.user.id}/${Date.now()}-${nomeSeguro}`;

        const { error: erroUpload } = await supabase.storage
            .from("galeria-jade")
            .upload(caminho, arquivo!);

        if (erroUpload) {
            setSalvando(false);
            setMensagem("Não foi possível enviar a imagem.");
            return;
        }

        const { error } = await supabase.from("galeria").insert({
            ...dadosRegistro,
            criado_por: session.user.id,
            arquivo_path: caminho,
        });

        if (error) {
            await supabase.storage.from("galeria-jade").remove([caminho]);
            setSalvando(false);
            setMensagem(
                "Não foi possível guardar o registro. Tente novamente."
            );
            return;
        }

        setSalvando(false);
        limparFormulario();
        setMensagem("Registro guardado com carinho.");
        await carregarGaleria();
    }

    async function excluirRegistro(registro: Registro) {
        const confirmar = window.confirm(
            `Excluir "${registro.titulo}" e a imagem vinculada? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        setExcluindoId(registro.id);
        setMensagem("");

        const { error: erroRegistro } = await supabase
            .from("galeria")
            .delete()
            .eq("id", registro.id);

        if (erroRegistro) {
            setExcluindoId(null);
            setMensagem("Não foi possível excluir este registro.");
            return;
        }

        const { error: erroImagem } = await supabase.storage
            .from("galeria-jade")
            .remove([registro.arquivo_path]);

        setExcluindoId(null);

        if (registroEditando?.id === registro.id) {
            limparFormulario();
        }

        if (erroImagem) {
            setMensagem(
                "O registro foi excluído, mas a imagem não pôde ser removida."
            );
        } else {
            setMensagem("Registro e imagem excluídos.");
        }

        await carregarGaleria();
    }

    function formatarData(data: string) {
        return new Intl.DateTimeFormat("pt-BR").format(
            new Date(`${data}T12:00:00`)
        );
    }

    return (
        <div className="pagina-saude">
            <p className="sobretitulo">FOTOS E ULTRASSONS</p>
            <h1>Galeria da Jade</h1>

            <p className="texto-introducao">
                Guardem aqui as imagens que contam a história da espera.
            </p>

            <form className="formulario-diario" onSubmit={salvarRegistro}>
                <h2>
                    {registroEditando
                        ? "Editar registro"
                        : "Guardar uma imagem"}
                </h2>

                <label htmlFor="titulo-galeria">Título</label>
                <input
                    id="titulo-galeria"
                    value={titulo}
                    onChange={(evento) => setTitulo(evento.target.value)}
                    placeholder="Ex.: Primeiro ultrassom"
                    required
                />

                <label htmlFor="tipo-galeria">Tipo de registro</label>
                <select
                    id="tipo-galeria"
                    value={tipo}
                    onChange={(evento) =>
                        setTipo(evento.target.value as "foto" | "ultrassom")
                    }
                >
                    <option value="foto">Foto</option>
                    <option value="ultrassom">Ultrassom</option>
                </select>

                <label htmlFor="data-galeria">Data</label>
                <input
                    id="data-galeria"
                    type="date"
                    value={dataRegistro}
                    onChange={(evento) => setDataRegistro(evento.target.value)}
                    required
                />

                <label htmlFor="descricao-galeria">Descrição</label>
                <textarea
                    id="descricao-galeria"
                    value={descricao}
                    onChange={(evento) => setDescricao(evento.target.value)}
                    rows={3}
                    placeholder="Um detalhe especial deste dia..."
                />

                <label htmlFor="imagem-galeria">
                    {registroEditando
                        ? "Trocar imagem (opcional)"
                        : "Imagem"}
                </label>
                <input
                    key={chaveArquivo}
                    id="imagem-galeria"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(evento) =>
                        setArquivo(evento.target.files?.[0] ?? null)
                    }
                    required={!registroEditando}
                />

                {registroEditando && (
                    <p className="fotos-selecionadas">
                        Deixe este campo vazio para manter a imagem atual.
                    </p>
                )}

                <div className="acoes-formulario">
                    <button className="botao-principal" disabled={salvando}>
                        {salvando
                            ? "Salvando..."
                            : registroEditando
                              ? "Salvar alterações"
                              : "Guardar na galeria"}
                    </button>

                    {registroEditando && (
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
                <h2>Memórias visuais</h2>

                {carregando ? (
                    <p>Carregando galeria...</p>
                ) : registros.length === 0 ? (
                    <p>A primeira imagem da Jade pode ser guardada agora.</p>
                ) : (
                    <div className="galeria-registros">
                        {registros.map((registro) => (
                            <article
                                className="cartao-galeria"
                                key={registro.id}
                            >
                                {registro.url ? (
                                    <a
                                        className="imagem-galeria"
                                        href={registro.url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <img
                                            src={registro.url}
                                            alt={registro.titulo}
                                        />
                                    </a>
                                ) : (
                                    <div className="imagem-indisponivel">
                                        Imagem indisponível
                                    </div>
                                )}

                                <div className="info-galeria">
                                    <p>
                                        {registro.tipo === "foto"
                                            ? "FOTO"
                                            : "ULTRASSOM"}{" "}
                                        · {formatarData(registro.data_registro)}
                                    </p>
                                    <h3>{registro.titulo}</h3>
                                    {registro.descricao && (
                                        <span>{registro.descricao}</span>
                                    )}
                                </div>

                                <div className="acoes-registro">
                                    <button
                                        type="button"
                                        className="botao-editar"
                                        onClick={() =>
                                            prepararEdicao(registro)
                                        }
                                    >
                                        Editar
                                    </button>

                                    <button
                                        type="button"
                                        className="botao-excluir"
                                        disabled={excluindoId === registro.id}
                                        onClick={() =>
                                            excluirRegistro(registro)
                                        }
                                    >
                                        {excluindoId === registro.id
                                            ? "Excluindo..."
                                            : "Excluir"}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Galeria;