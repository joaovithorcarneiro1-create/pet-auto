import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Car, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Cliente, Veiculo } from '../types/database';
import { listarClientes } from '../services/clientesService';
import {
  atualizarVeiculo,
  criarVeiculo,
  excluirVeiculo,
  listarVeiculos,
} from '../services/veiculosService';
import { formatPlateDisplay, normalizePlate } from '../utils/formatters';
import { validatePlate, validateRequiredText } from '../utils/validators';
import { AlertBanner, type AlertVariant } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';

export function VeiculosPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [placa, setPlaca] = useState('');
  const [modelo, setModelo] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [errors, setErrors] = useState<{ placa?: string; modelo?: string; clienteId?: string }>(
    {},
  );
  const [feedback, setFeedback] = useState<{ variant: AlertVariant; message: string } | null>(
    null,
  );
  const [editingVeiculo, setEditingVeiculo] = useState<Veiculo | null>(null);
  const [veiculoToDelete, setVeiculoToDelete] = useState<Veiculo | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const fetchClientesOptions = useCallback(async () => {
    try {
      const data = await listarClientes();
      setClientes(data);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error ? error.message : 'Erro ao carregar a lista de clientes.',
      });
    }
  }, []);

  const fetchVeiculos = useCallback(async (search: string) => {
    setLoadingList(true);
    try {
      const data = await listarVeiculos(search);
      setVeiculos(data);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message:
          error instanceof Error ? error.message : 'Erro ao carregar os veículos cadastrados.',
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchClientesOptions();
  }, [fetchClientesOptions]);

  useEffect(() => {
    void fetchVeiculos(debouncedSearch);
  }, [debouncedSearch, fetchVeiculos]);

  function handleResetForm() {
    setPlaca('');
    setModelo('');
    setClienteId('');
    setErrors({});
    setEditingVeiculo(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    const placaError = validatePlate(placa);
    const modeloError = validateRequiredText(modelo, 'o modelo/identificação do veículo', 2);
    const clienteError = clienteId ? null : 'Selecione o cliente responsável pelo veículo.';

    if (placaError || modeloError || clienteError) {
      setErrors({
        placa: placaError ?? undefined,
        modelo: modeloError ?? undefined,
        clienteId: clienteError ?? undefined,
      });
      setFeedback({
        variant: 'error',
        message: 'Revise os campos obrigatórios do veículo antes de salvar.',
      });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      if (editingVeiculo) {
        await atualizarVeiculo(editingVeiculo.id, {
          placa,
          modelo,
          cliente_id: clienteId,
        });
        setFeedback({
          variant: 'success',
          message: 'Veículo atualizado com sucesso.',
        });
      } else {
        await criarVeiculo({
          placa,
          modelo,
          cliente_id: clienteId,
        });
        setFeedback({
          variant: 'success',
          message: 'Veículo cadastrado com sucesso.',
        });
      }

      handleResetForm();
      await fetchVeiculos(debouncedSearch);
    } catch (error) {
      setFeedback({
        variant: 'error',
        message: error instanceof Error ? error.message : 'Erro ao salvar os dados do veículo.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!veiculoToDelete) return;

    setDeleting(true);
    setFeedback(null);
    try {
      await excluirVeiculo(veiculoToDelete.id);
      if (editingVeiculo?.id === veiculoToDelete.id) {
        handleResetForm();
      }
      setVeiculoToDelete(null);
      setFeedback({
        variant: 'success',
        message: 'Veículo excluído com sucesso.',
      });
      await fetchVeiculos(debouncedSearch);
    } catch (error) {
      setVeiculoToDelete(null);
      setFeedback({
        variant: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível excluir o veículo.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Gerenciamento de Veículos</h2>
          <p className="page-header__description">
            Vincule veículos pela placa única e associe cada automóvel ao cliente responsável.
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

      <section className="card" aria-labelledby="form-veiculo-title">
        <div className="card__header">
          <div>
            <h3 id="form-veiculo-title" className="card__title">
              <Plus size={18} />
              <span>{editingVeiculo ? 'Editar Veículo' : 'Novo Veículo'}</span>
            </h3>
            <p className="card__subtitle">
              A placa é única no sistema e aceita padrão antigo ou Mercosul.
            </p>
          </div>
        </div>

        <div className="card__body">
          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field col-3">
              <label className="form-label" htmlFor="veiculo-placa">
                Placa<span className="form-label__required">*</span>
              </label>
              <input
                id="veiculo-placa"
                type="text"
                className={`form-control ${errors.placa ? 'form-control--error' : ''}`}
                placeholder="ABC1D23"
                value={placa}
                maxLength={8}
                disabled={submitting}
                onChange={(e) => {
                  setPlaca(normalizePlate(e.target.value));
                  if (errors.placa) setErrors((prev) => ({ ...prev, placa: undefined }));
                }}
              />
              {errors.placa && <span className="form-error">{errors.placa}</span>}
            </div>

            <div className="form-field col-4">
              <label className="form-label" htmlFor="veiculo-modelo">
                Modelo / Identificação<span className="form-label__required">*</span>
              </label>
              <input
                id="veiculo-modelo"
                type="text"
                className={`form-control ${errors.modelo ? 'form-control--error' : ''}`}
                placeholder="Ex.: Marca, modelo e ano"
                value={modelo}
                disabled={submitting}
                onChange={(e) => {
                  setModelo(e.target.value);
                  if (errors.modelo) setErrors((prev) => ({ ...prev, modelo: undefined }));
                }}
              />
              {errors.modelo && <span className="form-error">{errors.modelo}</span>}
            </div>

            <div className="form-field col-5" style={{ gridColumn: 'span 5' }}>
              <label className="form-label" htmlFor="veiculo-cliente">
                Cliente responsável<span className="form-label__required">*</span>
              </label>
              <select
                id="veiculo-cliente"
                className={`form-control ${errors.clienteId ? 'form-control--error' : ''}`}
                value={clienteId}
                disabled={submitting}
                onChange={(e) => {
                  setClienteId(e.target.value);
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

            <div className="col-12 form-actions">
              {(editingVeiculo || placa || modelo || clienteId) && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleResetForm}
                  disabled={submitting}
                >
                  {editingVeiculo ? 'Cancelar edição' : 'Limpar'}
                </button>
              )}
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting
                  ? 'Salvando...'
                  : editingVeiculo
                    ? 'Salvar alterações'
                    : 'Cadastrar veículo'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="card" aria-labelledby="lista-veiculos-title">
        <div className="card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 id="lista-veiculos-title" className="card__title">
              Veículos Cadastrados
            </h3>
            <span className="count-pill">{veiculos.length}</span>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              type="search"
              className="form-control search-box__input"
              placeholder="Pesquisar por placa ou modelo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Pesquisar veículos por placa ou modelo"
            />
          </div>
        </div>

        {loadingList ? (
          <LoadingState message="Carregando veículos..." />
        ) : veiculos.length === 0 ? (
          <EmptyState
            icon={Car}
            title={
              debouncedSearch.trim()
                ? 'Nenhum veículo encontrado para esta pesquisa'
                : 'Nenhum veículo cadastrado'
            }
            description={
              debouncedSearch.trim()
                ? 'Tente buscar por outra placa ou modelo.'
                : 'Cadastre um veículo acima vinculando-o a um cliente existente.'
            }
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Placa</th>
                  <th>Modelo / Identificação</th>
                  <th>Cliente responsável</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {veiculos.map((veiculo) => (
                  <tr key={veiculo.id}>
                    <td>
                      <span className="plate-pill">{formatPlateDisplay(veiculo.placa)}</span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{veiculo.modelo}</td>
                    <td>{veiculo.cliente?.nome ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => {
                            setEditingVeiculo(veiculo);
                            setPlaca(veiculo.placa);
                            setModelo(veiculo.modelo);
                            setClienteId(veiculo.cliente_id);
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
                          onClick={() => setVeiculoToDelete(veiculo)}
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
        open={Boolean(veiculoToDelete)}
        title="Excluir veículo"
        loading={deleting}
        message={
          veiculoToDelete
            ? `Tem certeza que deseja excluir o veículo "${formatPlateDisplay(veiculoToDelete.placa)}"? Veículos com atendimentos vinculados não podem ser removidos.`
            : ''
        }
        onCancel={() => setVeiculoToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
