import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ClipboardList, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Atendimento, Cliente, Veiculo } from '../types/database';
import { listarClientes } from '../services/clientesService';
import { listarVeiculos } from '../services/veiculosService';
import {
  atualizarAtendimento,
  criarAtendimento,
  excluirAtendimento,
  listarAtendimentos,
} from '../services/atendimentosService';
import { formatDateBr, formatPlateDisplay, getTodayIsoDate } from '../utils/formatters';
import { validateDate, validateRequiredText } from '../utils/validators';
import { AlertBanner, type AlertVariant } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';

export function AtendimentosPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [clienteId, setClienteId] = useState('');
  const [veiculoId, setVeiculoId] = useState('');
  const [dataAtendimento, setDataAtendimento] = useState(getTodayIsoDate());
  const [descricao, setDescricao] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [errors, setErrors] = useState<{
    clienteId?: string;
    veiculoId?: string;
    dataAtendimento?: string;
    descricao?: string;
  }>({});
  const [feedback, setFeedback] = useState<{ variant: AlertVariant; message: string } | null>(
    null,
  );
  const [editingAtendimento, setEditingAtendimento] = useState<Atendimento | null>(null);
  const [atendimentoToDelete, setAtendimentoToDelete] = useState<Atendimento | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [clientesData, veiculosData] = await Promise.all([
        listarClientes(),
        listarVeiculos(),
      ]);
      setClientes(clientesData);
      setVeiculos(veiculosData);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Erro ao carregar clientes e veículos para o atendimento.',
      });
    }
  }, []);

  const fetchAtendimentos = useCallback(async (search: string) => {
    setLoadingList(true);
    try {
      const data = await listarAtendimentos(search);
      setAtendimentos(data);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Erro ao carregar o histórico de atendimentos.',
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchReferenceData();
  }, [fetchReferenceData]);

  useEffect(() => {
    void fetchAtendimentos(debouncedSearch);
  }, [debouncedSearch, fetchAtendimentos]);

  const veiculosDoCliente = clienteId
    ? veiculos.filter((veiculo) => veiculo.cliente_id === clienteId)
    : veiculos;

  function handleResetForm() {
    setClienteId('');
    setVeiculoId('');
    setDataAtendimento(getTodayIsoDate());
    setDescricao('');
    setErrors({});
    setEditingAtendimento(null);
  }

  function handleSelectVeiculo(selectedVeiculoId: string) {
    setVeiculoId(selectedVeiculoId);
    if (errors.veiculoId) {
      setErrors((prev) => ({ ...prev, veiculoId: undefined }));
    }

    if (!clienteId && selectedVeiculoId) {
      const found = veiculos.find((item) => item.id === selectedVeiculoId);
      if (found) {
        setClienteId(found.cliente_id);
        setErrors((prev) => ({ ...prev, clienteId: undefined }));
      }
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    const clienteError = clienteId ? null : 'Selecione o cliente do atendimento.';
    const veiculoError = veiculoId ? null : 'Selecione o veículo atendido.';
    const dataError = validateDate(dataAtendimento);
    const descricaoError = validateRequiredText(descricao, 'a descrição do serviço realizado', 5);

    if (clienteError || veiculoError || dataError || descricaoError) {
      setErrors({
        clienteId: clienteError ?? undefined,
        veiculoId: veiculoError ?? undefined,
        dataAtendimento: dataError ?? undefined,
        descricao: descricaoError ?? undefined,
      });
      setFeedback({
        variant: 'error',
        message: 'Preencha todos os campos obrigatórios para registrar o atendimento.',
      });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const payload = {
        cliente_id: clienteId,
        veiculo_id: veiculoId,
        data_atendimento: dataAtendimento,
        descricao,
      };

      if (editingAtendimento) {
        await atualizarAtendimento(editingAtendimento.id, payload);
        setFeedback({
          variant: 'success',
          message: 'Atendimento atualizado com sucesso.',
        });
      } else {
        await criarAtendimento(payload);
        setFeedback({
          variant: 'success',
          message: 'Atendimento registrado com sucesso.',
        });
      }

      handleResetForm();
      await fetchAtendimentos(debouncedSearch);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message: error instanceof Error ? error.message : 'Erro ao salvar o atendimento.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!atendimentoToDelete) return;

    setDeleting(true);
    setFeedback(null);
    try {
      await excluirAtendimento(atendimentoToDelete.id);
      if (editingAtendimento?.id === atendimentoToDelete.id) {
        handleResetForm();
      }
      setAtendimentoToDelete(null);
      setFeedback({
        variant: 'success',
        message: 'Atendimento excluído com sucesso.',
      });
      await fetchAtendimentos(debouncedSearch);
    } catch (error) {
      setAtendimentoToDelete(null);
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível excluir o atendimento.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Gerenciamento de Atendimentos</h2>
          <p className="page-header__description">
            Registre ordens de serviço por cliente e veículo e acompanhe o histórico completo.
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

      <section className="card" aria-labelledby="form-atendimento-title">
        <div className="card__header">
          <div>
            <h3 id="form-atendimento-title" className="card__title">
              <Plus size={18} />
              <span>{editingAtendimento ? 'Editar Atendimento' : 'Registrar Atendimento'}</span>
            </h3>
            <p className="card__subtitle">
              Associe o atendimento ao cliente e ao veículo correspondente.
            </p>
          </div>
        </div>

        <div className="card__body">
          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field col-4">
              <label className="form-label" htmlFor="atendimento-cliente">
                Cliente<span className="form-label__required">*</span>
              </label>
              <select
                id="atendimento-cliente"
                className={`form-control ${errors.clienteId ? 'form-control--error' : ''}`}
                value={clienteId}
                disabled={submitting}
                onChange={(e) => {
                  setClienteId(e.target.value);
                  setVeiculoId('');
                  if (errors.clienteId) setErrors((prev) => ({ ...prev, clienteId: undefined }));
                }}
              >
                <option value="">
                  {clientes.length === 0
                    ? 'Nenhum cliente cadastrado ainda'
                    : 'Selecione um cliente...'}
                </option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nome}
                  </option>
                ))}
              </select>
              {errors.clienteId && <span className="form-error">{errors.clienteId}</span>}
            </div>

            <div className="form-field col-4">
              <label className="form-label" htmlFor="atendimento-veiculo">
                Veículo<span className="form-label__required">*</span>
              </label>
              <select
                id="atendimento-veiculo"
                className={`form-control ${errors.veiculoId ? 'form-control--error' : ''}`}
                value={veiculoId}
                disabled={submitting}
                onChange={(e) => handleSelectVeiculo(e.target.value)}
              >
                <option value="">
                  {veiculosDoCliente.length === 0
                    ? clienteId
                      ? 'Este cliente não possui veículos vinculados'
                      : 'Nenhum veículo cadastrado ainda'
                    : 'Selecione um veículo...'}
                </option>
                {veiculosDoCliente.map((veiculo) => (
                  <option key={veiculo.id} value={veiculo.id}>
                    {formatPlateDisplay(veiculo.placa)} — {veiculo.modelo}
                  </option>
                ))}
              </select>
              {errors.veiculoId && <span className="form-error">{errors.veiculoId}</span>}
            </div>

            <div className="form-field col-4">
              <label className="form-label" htmlFor="atendimento-data">
                Data do atendimento<span className="form-label__required">*</span>
              </label>
              <input
                id="atendimento-data"
                type="date"
                className={`form-control ${errors.dataAtendimento ? 'form-control--error' : ''}`}
                value={dataAtendimento}
                disabled={submitting}
                onChange={(e) => {
                  setDataAtendimento(e.target.value);
                  if (errors.dataAtendimento) {
                    setErrors((prev) => ({ ...prev, dataAtendimento: undefined }));
                  }
                }}
              />
              {errors.dataAtendimento && (
                <span className="form-error">{errors.dataAtendimento}</span>
              )}
            </div>

            <div className="form-field col-12">
              <label className="form-label" htmlFor="atendimento-descricao">
                Descrição do serviço realizado<span className="form-label__required">*</span>
              </label>
              <textarea
                id="atendimento-descricao"
                className={`form-control form-control--textarea ${
                  errors.descricao ? 'form-control--error' : ''
                }`}
                placeholder="Descreva os serviços executados, peças substituídas e observações técnicas..."
                value={descricao}
                disabled={submitting}
                onChange={(e) => {
                  setDescricao(e.target.value);
                  if (errors.descricao) setErrors((prev) => ({ ...prev, descricao: undefined }));
                }}
              />
              {errors.descricao && <span className="form-error">{errors.descricao}</span>}
            </div>

            <div className="col-12 form-actions">
              {(editingAtendimento || clienteId || veiculoId || descricao) && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleResetForm}
                  disabled={submitting}
                >
                  {editingAtendimento ? 'Cancelar edição' : 'Limpar'}
                </button>
              )}
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting
                  ? 'Salvando...'
                  : editingAtendimento
                    ? 'Salvar alterações'
                    : 'Registrar atendimento'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="card" aria-labelledby="historico-atendimentos-title">
        <div className="card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 id="historico-atendimentos-title" className="card__title">
              Histórico de Atendimentos
            </h3>
            <span className="count-pill">{atendimentos.length}</span>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              type="search"
              className="form-control search-box__input"
              placeholder="Pesquisar por cliente ou placa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Pesquisar atendimentos por cliente ou placa"
            />
          </div>
        </div>

        {loadingList ? (
          <LoadingState message="Carregando histórico de atendimentos..." />
        ) : atendimentos.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={
              debouncedSearch.trim()
                ? 'Nenhum atendimento encontrado para esta pesquisa'
                : 'Nenhum atendimento registrado'
            }
            description={
              debouncedSearch.trim()
                ? 'Tente buscar por outro nome de cliente ou placa.'
                : 'Registre o primeiro atendimento utilizando o formulário acima.'
            }
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Cliente</th>
                  <th>Veículo</th>
                  <th>Descrição do serviço</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {atendimentos.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateBr(item.data_atendimento)}</td>
                    <td style={{ fontWeight: 500 }}>{item.cliente?.nome ?? '—'}</td>
                    <td>
                      {item.veiculo ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span className="plate-pill" style={{ width: 'fit-content' }}>
                            {formatPlateDisplay(item.veiculo.placa)}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            {item.veiculo.modelo}
                          </span>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{item.descricao}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => {
                            setEditingAtendimento(item);
                            setClienteId(item.cliente_id);
                            setVeiculoId(item.veiculo_id);
                            setDataAtendimento(item.data_atendimento);
                            setDescricao(item.descricao);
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
                          onClick={() => setAtendimentoToDelete(item)}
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
        open={Boolean(atendimentoToDelete)}
        title="Excluir atendimento"
        loading={deleting}
        message="Tem certeza que deseja excluir este registro de atendimento? Essa ação não poderá ser desfeita."
        onCancel={() => setAtendimentoToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
