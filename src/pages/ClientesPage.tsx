import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import type { Cliente } from '../types/database';
import {
  atualizarCliente,
  criarCliente,
  excluirCliente,
  listarClientes,
} from '../services/clientesService';
import { formatPhone } from '../utils/formatters';
import { validatePhone, validateRequiredText } from '../utils/validators';
import { AlertBanner, type AlertVariant } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';

export function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [errors, setErrors] = useState<{ nome?: string; telefone?: string }>({});
  const [feedback, setFeedback] = useState<{ variant: AlertVariant; message: string } | null>(
    null,
  );
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [clienteToDelete, setClienteToDelete] = useState<Cliente | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const fetchClientes = useCallback(async (search: string) => {
    setLoadingList(true);
    try {
      const data = await listarClientes(search);
      setClientes(data);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error ? error.message : 'Erro ao carregar a lista de clientes.',
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchClientes(debouncedSearch);
  }, [debouncedSearch, fetchClientes]);

  function handleResetForm() {
    setNome('');
    setTelefone('');
    setErrors({});
    setEditingCliente(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    const nomeError = validateRequiredText(nome, 'o nome completo do cliente', 3);
    const telefoneError = validatePhone(telefone);

    if (nomeError || telefoneError) {
      setErrors({
        nome: nomeError ?? undefined,
        telefone: telefoneError ?? undefined,
      });
      setFeedback({
        variant: 'error',
        message: 'Revise os campos obrigatórios antes de continuar.',
      });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      if (editingCliente) {
        await atualizarCliente(editingCliente.id, { nome, telefone });
        setFeedback({
          variant: 'success',
          message: 'Dados do cliente atualizados com sucesso.',
        });
      } else {
        await criarCliente({ nome, telefone });
        setFeedback({
          variant: 'success',
          message: 'Cliente cadastrado com sucesso.',
        });
      }

      handleResetForm();
      await fetchClientes(debouncedSearch);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message: error instanceof Error ? error.message : 'Erro ao salvar os dados do cliente.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!clienteToDelete) return;

    setDeleting(true);
    setFeedback(null);
    try {
      await excluirCliente(clienteToDelete.id);
      if (editingCliente?.id === clienteToDelete.id) {
        handleResetForm();
      }
      setClienteToDelete(null);
      setFeedback({
        variant: 'success',
        message: 'Cliente excluído com sucesso.',
      });
      await fetchClientes(debouncedSearch);
    } catch (error) {
      setClienteToDelete(null);
      setFeedback({
        variant: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível excluir o cliente.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Gerenciamento de Clientes</h2>
          <p className="page-header__description">
            Cadastre, pesquise e mantenha atualizados os dados de contato dos clientes.
          </p>
        </div>
      </div>

      {feedback && (
        <AlertBanner
          variant={feedback.variant}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      <section className="card" aria-labelledby="form-cliente-title">
        <div className="card__header">
          <div>
            <h3 id="form-cliente-title" className="card__title">
              <Plus size={18} />
              <span>{editingCliente ? 'Editar Cliente' : 'Novo Cliente'}</span>
            </h3>
            <p className="card__subtitle">
              Preencha o nome completo e um telefone válido para contato.
            </p>
          </div>
        </div>

        <div className="card__body">
          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field col-6">
              <label className="form-label" htmlFor="cliente-nome">
                Nome completo<span className="form-label__required">*</span>
              </label>
              <input
                id="cliente-nome"
                type="text"
                className={`form-control ${errors.nome ? 'form-control--error' : ''}`}
                placeholder="Ex.: Nome e sobrenome do cliente"
                value={nome}
                disabled={submitting}
                onChange={(e) => {
                  setNome(e.target.value);
                  if (errors.nome) setErrors((prev) => ({ ...prev, nome: undefined }));
                }}
              />
              {errors.nome && <span className="form-error">{errors.nome}</span>}
            </div>

            <div className="form-field col-6">
              <label className="form-label" htmlFor="cliente-telefone">
                Telefone<span className="form-label__required">*</span>
              </label>
              <input
                id="cliente-telefone"
                type="tel"
                className={`form-control ${errors.telefone ? 'form-control--error' : ''}`}
                placeholder="(00) 00000-0000"
                value={telefone}
                disabled={submitting}
                onChange={(e) => {
                  setTelefone(formatPhone(e.target.value));
                  if (errors.telefone) setErrors((prev) => ({ ...prev, telefone: undefined }));
                }}
              />
              {errors.telefone && <span className="form-error">{errors.telefone}</span>}
            </div>

            <div className="col-12 form-actions">
              {(editingCliente || nome || telefone) && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleResetForm}
                  disabled={submitting}
                >
                  {editingCliente ? 'Cancelar edição' : 'Limpar'}
                </button>
              )}
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting
                  ? 'Salvando...'
                  : editingCliente
                    ? 'Salvar alterações'
                    : 'Cadastrar cliente'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="card" aria-labelledby="lista-clientes-title">
        <div className="card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 id="lista-clientes-title" className="card__title">
              Clientes Cadastrados
            </h3>
            <span className="count-pill">{clientes.length}</span>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              type="search"
              className="form-control search-box__input"
              placeholder="Pesquisar por nome ou telefone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Pesquisar clientes por nome ou telefone"
            />
          </div>
        </div>

        {loadingList ? (
          <LoadingState message="Carregando clientes..." />
        ) : clientes.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              debouncedSearch.trim()
                ? 'Nenhum cliente encontrado para esta pesquisa'
                : 'Nenhum cliente cadastrado'
            }
            description={
              debouncedSearch.trim()
                ? 'Tente buscar por outro nome ou número de telefone.'
                : 'Utilize o formulário acima para cadastrar o primeiro cliente da Pet Automóveis e Peças.'
            }
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nome completo</th>
                  <th>Telefone</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td style={{ fontWeight: 500 }}>{cliente.nome}</td>
                    <td>{cliente.telefone}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => {
                            setEditingCliente(cliente);
                            setNome(cliente.nome);
                            setTelefone(formatPhone(cliente.telefone));
                            setErrors({});
                            setFeedback(null);
                          }}
                        >
                          <Pencil size={14} />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => setClienteToDelete(cliente)}
                        >
                          <Trash2 size={14} />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(clienteToDelete)}
        title="Excluir cliente"
        loading={deleting}
        message={
          clienteToDelete
            ? `Tem certeza que deseja excluir o cliente "${clienteToDelete.nome}"? Clientes que possuam veículos ou atendimentos vinculados não podem ser excluídos.`
            : ''
        }
        onCancel={() => setClienteToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
