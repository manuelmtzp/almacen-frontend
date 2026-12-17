import { useCallback, useEffect, useState } from "react";
import { create, get, remove, update } from "../api.js";

const emptyClient = { nombre: "", aliasName: "", rfc: "" };
const emptyAddress = {
  calle: "",
  numero: "",
  colonia: "",
  ciudad: "",
  estado: "",
  pais: "",
  principal: "",
};

function ClientsPage({ setNotice, canWrite }) {
  const [clients, setClients] = useState([]);
  const [relations, setRelations] = useState([]);
  const [form, setForm] = useState(emptyClient);
  const [editingId, setEditingId] = useState(null);
  const [currentClient, setCurrentClient] = useState(null);
  const [addressEditorOpen, setAddressEditorOpen] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const clientColumnCount = canWrite ? 8 : 7;

  const loadClients = useCallback(async () => {
    try {
      const [clientData, clientAddressRelations] = await Promise.all([
        get("/clientes"),
        get("/clientes-direcciones"),
      ]);
      setClients(clientData);
      setRelations(clientAddressRelations);
    } catch (error) {
      setNotice({
        message: `No se pudieron cargar los clientes: ${error.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [setNotice]);

  async function loadAddresses(clientId) {
    try {
      setAddresses(await get(`/direcciones/cliente/${clientId}`));
    } catch (error) {
      setNotice({
        message: `No se pudieron cargar las direcciones: ${error.message}`,
        type: "error",
      });
    }
  }

  useEffect(() => {
    Promise.resolve().then(loadClients);
  }, [loadClients]);

  function resetAddressForm() {
    setAddressForm(emptyAddress);
    setEditingAddressId(null);
  }

  function resetClientForm() {
    setForm(emptyClient);
    setEditingId(null);
    setCurrentClient(null);
    setAddressEditorOpen(false);
    setAddresses([]);
    resetAddressForm();
  }

  async function refreshAll() {
    setLoading(true);
    await loadClients();
    if (addressEditorOpen && currentClient) {
      await loadAddresses(currentClient.id);
    }
  }

  async function openAddressEditor(client) {
    setCurrentClient(client);
    setAddressEditorOpen(true);
    resetAddressForm();
    await loadAddresses(client.id);
    document.getElementById("address-editor")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function handleClientSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      nombre: form.nombre.trim(),
      aliasName: form.aliasName.trim(),
      rfc: form.rfc.trim(),
    };
    try {
      if (editingId === null) {
        await create("/clientes", payload);
        resetClientForm();
      } else {
        await update(`/clientes/${editingId}`, payload);
        setCurrentClient((client) =>
          client ? { ...client, nombre: payload.nombre } : client,
        );
      }
      setNotice({
        message: editingId === null ? "Cliente creado." : "Cliente actualizado.",
        type: "success",
      });
      await refreshAll();
    } catch (error) {
      setNotice({
        message: `No se pudo guardar el cliente: ${error.message}`,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  function editClient(client) {
    setEditingId(client.id);
    setCurrentClient(client);
    setForm({
      nombre: client.nombre || "",
      aliasName: client.aliasName || "",
      rfc: client.rfc || "",
    });
    setAddressEditorOpen(false);
    resetAddressForm();
  }

  async function deleteClient(client) {
    if (
      !window.confirm(
        `¿Eliminar al cliente "${client.nombre}"? Primero debe quedar sin direcciones asociadas.`,
      )
    ) {
      return;
    }
    setDeletingId(client.id);
    try {
      await remove(`/clientes/${client.id}`);
      if (String(editingId) === String(client.id)) resetClientForm();
      setNotice({ message: "Cliente eliminado.", type: "success" });
      await refreshAll();
    } catch (error) {
      setNotice({
        message: `No se pudo eliminar el cliente: ${error.message}`,
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAddressSubmit(event) {
    event.preventDefault();
    if (!currentClient) {
      setNotice({ message: "Selecciona primero un cliente.", type: "error" });
      return;
    }
    setSavingAddress(true);
    const payload = {
      clienteId: Number(currentClient.id),
      calle: addressForm.calle.trim(),
      numero: addressForm.numero.trim(),
      colonia: addressForm.colonia.trim(),
      ciudad: addressForm.ciudad.trim(),
      estado: addressForm.estado.trim(),
      pais: addressForm.pais.trim(),
      principal: addressForm.principal.trim().toUpperCase(),
    };
    try {
      if (editingAddressId === null) {
        await create("/direcciones", payload);
      } else {
        await update(`/direcciones/${editingAddressId}`, payload);
      }
      setNotice({
        message:
          editingAddressId === null
            ? "Dirección creada."
            : "Dirección actualizada.",
        type: "success",
      });
      resetAddressForm();
      await refreshAll();
    } catch (error) {
      setNotice({
        message: `No se pudo guardar la dirección: ${error.message}`,
        type: "error",
      });
    } finally {
      setSavingAddress(false);
    }
  }

  function editAddress(address) {
    setEditingAddressId(address.id);
    setAddressForm({
      calle: address.calle || "",
      numero: address.numero || "",
      colonia: address.colonia || "",
      ciudad: address.ciudad || "",
      estado: address.estado || "",
      pais: address.pais || "",
      principal: address.principal || "",
    });
  }

  async function deleteAddress(address) {
    if (!window.confirm(`¿Eliminar la dirección "${address.calle} ${address.numero}"?`)) {
      return;
    }
    setDeletingId(address.id);
    try {
      await remove(`/direcciones/${address.id}`);
      if (String(editingAddressId) === String(address.id)) resetAddressForm();
      setNotice({ message: "Dirección eliminada.", type: "success" });
      await refreshAll();
    } catch (error) {
      setNotice({
        message: `No se pudo eliminar la dirección: ${error.message}`,
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      {canWrite && (
        <section className="card">
          <h2>{editingId === null ? "Nuevo cliente" : `Editar cliente #${editingId}`}</h2>
          <form onSubmit={handleClientSubmit}>
            <div className="form-grid">
              <label>
                Nombre
                <input
                  maxLength={200}
                  required
                  value={form.nombre}
                  onChange={(event) =>
                    setForm({ ...form, nombre: event.target.value })
                  }
                />
              </label>
              <label>
                Alias
                <input
                  maxLength={50}
                  required
                  value={form.aliasName}
                  onChange={(event) =>
                    setForm({ ...form, aliasName: event.target.value })
                  }
                />
              </label>
              <label>
                RFC
                <input
                  maxLength={17}
                  required
                  value={form.rfc}
                  onChange={(event) => setForm({ ...form, rfc: event.target.value })}
                />
              </label>
            </div>
            <p className="muted">Editar el cliente conserva las direcciones asociadas.</p>
            <div className="actions">
              <button className="button primary" disabled={saving} type="submit">
                {saving
                  ? "Guardando…"
                  : editingId === null
                    ? "Guardar cliente"
                    : "Actualizar cliente"}
              </button>
              {editingId !== null && (
                <>
                  <button className="button" onClick={resetClientForm} type="button">
                    Cancelar edición
                  </button>
                  <button
                    className="button"
                    onClick={() => {
                      if (currentClient) openAddressEditor(currentClient);
                    }}
                    type="button"
                  >
                    Editar direcciones
                  </button>
                </>
              )}
            </div>
          </form>
        </section>
      )}

      {canWrite && addressEditorOpen && currentClient && (
        <section className="card" id="address-editor">
          <h2>Direcciones de {currentClient.nombre}</h2>
          <p className="muted">
            Usa P para la principal. Cada código debe ser único para ese cliente;
            para cambiar la principal, cambia primero el código de la dirección actual.
          </p>
          <form onSubmit={handleAddressSubmit}>
            <div className="form-grid">
              <AddressField
                label="Calle"
                name="calle"
                value={addressForm.calle}
                onChange={(value) => setAddressForm({ ...addressForm, calle: value })}
                maxLength={100}
              />
              <AddressField
                label="Número"
                name="numero"
                value={addressForm.numero}
                onChange={(value) => setAddressForm({ ...addressForm, numero: value })}
                maxLength={50}
              />
              <AddressField
                label="Colonia"
                name="colonia"
                value={addressForm.colonia}
                onChange={(value) => setAddressForm({ ...addressForm, colonia: value })}
                maxLength={100}
              />
              <AddressField
                label="Ciudad"
                name="ciudad"
                value={addressForm.ciudad}
                onChange={(value) => setAddressForm({ ...addressForm, ciudad: value })}
                maxLength={100}
              />
              <AddressField
                label="Estado"
                name="estado"
                value={addressForm.estado}
                onChange={(value) => setAddressForm({ ...addressForm, estado: value })}
                maxLength={100}
              />
              <AddressField
                label="País"
                name="pais"
                value={addressForm.pais}
                onChange={(value) => setAddressForm({ ...addressForm, pais: value })}
                maxLength={80}
              />
              <label>
                Código principal
                <input
                  maxLength={1}
                  minLength={1}
                  required
                  value={addressForm.principal}
                  onChange={(event) =>
                    setAddressForm({
                      ...addressForm,
                      principal: event.target.value.slice(0, 1).toUpperCase(),
                    })
                  }
                />
              </label>
            </div>
            <div className="actions">
              <button
                className="button primary"
                disabled={savingAddress}
                type="submit"
              >
                {savingAddress
                  ? "Guardando…"
                  : editingAddressId === null
                    ? "Guardar dirección"
                    : "Actualizar dirección"}
              </button>
              {editingAddressId !== null && (
                <button className="button" onClick={resetAddressForm} type="button">
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
          <div className="table-wrap address-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Calle</th>
                  <th>Número</th>
                  <th>Colonia</th>
                  <th>Ciudad</th>
                  <th>Estado</th>
                  <th>País</th>
                  <th>Código</th>
                  {canWrite && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {addresses.length === 0 ? (
                  <EmptyRow columns={9} message="Este cliente no tiene direcciones." />
                ) : (
                  addresses.map((address) => (
                    <tr key={address.id}>
                      <td>{address.id}</td>
                      <td>{address.calle}</td>
                      <td>{address.numero}</td>
                      <td>{address.colonia}</td>
                      <td>{address.ciudad}</td>
                      <td>{address.estado}</td>
                      <td>{address.pais}</td>
                      <td>{address.principal}</td>
                      <td className="actions-cell">
                        <button
                          className="button small"
                          onClick={() => editAddress(address)}
                          type="button"
                        >
                          Editar
                        </button>
                        <button
                          className="button small danger"
                          disabled={deletingId === address.id}
                          onClick={() => deleteAddress(address)}
                          type="button"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <div className="toolbar">
          <h2>Clientes registrados</h2>
          <button
            className="button"
            disabled={loading}
            onClick={refreshAll}
            type="button"
          >
            Actualizar lista
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Alias</th>
                <th>RFC</th>
                <th>Direcciones</th>
                <th>Alta</th>
                <th>Activo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <EmptyRow
                  columns={clientColumnCount}
                  message="Cargando clientes…"
                />
              ) : clients.length === 0 ? (
                <EmptyRow
                  columns={clientColumnCount}
                  message="No hay clientes registrados."
                />
              ) : (
                clients.map((client) => {
                  const clientAddresses = relations
                    .filter(
                      (relation) =>
                        String(relation.clienteId) === String(client.id),
                    )
                    .map(
                      (relation) =>
                        `${relation.direccionDescripcion} (${relation.principal})`,
                    )
                    .filter(Boolean)
                    .join(" | ");
                  return (
                    <tr key={client.id}>
                      <td>{client.id}</td>
                      <td>{client.nombre}</td>
                      <td>{client.aliasName}</td>
                      <td>{client.rfc}</td>
                      <td>{clientAddresses || "Sin dirección"}</td>
                      <td>{formatDate(client.fechaAlta)}</td>
                      <td>{client.activo ? "Sí" : "No"}</td>
                      {canWrite && (
                        <td className="actions-cell">
                          <button
                            className="button small"
                            onClick={() => editClient(client)}
                            type="button"
                          >
                            Editar
                          </button>
                          <button
                            className="button small danger"
                            disabled={deletingId === client.id}
                            onClick={() => deleteClient(client)}
                            type="button"
                          >
                            Eliminar
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function AddressField({ label, name, value, onChange, maxLength }) {
  return (
    <label>
      {label}
      <input
        maxLength={maxLength}
        name={name}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function EmptyRow({ columns, message }) {
  return (
    <tr>
      <td className="empty" colSpan={columns}>
        {message}
      </td>
    </tr>
  );
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("es-MX") : "—";
}

export default ClientsPage;
