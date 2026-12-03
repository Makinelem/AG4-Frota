let session;

try {
  session = JSON.parse(localStorage.getItem("frotaAG4Session") || "null");
} catch {
  session = null;
}

if (!session) {
  window.location.href = "index.html";
} else {
  const userInfo = document.querySelector("#userInfo");
  const nav = document.querySelector("#bottomNav");
  const logoutButton = document.querySelector("#logoutButton");

  if (userInfo) userInfo.textContent = session.name || "";

  const tabs = [
    { label: "Início", href: "app.html", icon: "img/ini.svg", roles: ["usuario", "gerente", "administrador"] },
    { label: "Veículos", href: "veic.html", icon: "img/vei.svg", roles: ["usuario", "gerente", "administrador"] },
    { label: "Motoristas", href: "mot.html", icon: "img/mot.svg", roles: ["usuario", "gerente", "administrador"] },
    { label: "Abastecimentos", href: "abast.html", icon: "img/aba.svg", roles: ["usuario", "gerente", "administrador"] },
    { label: "Revisão", href: "rev.html", icon: "img/rev.svg", roles: ["gerente", "administrador"] },
    { label: "Manutenção", href: "manut.html", icon: "img/man.svg", roles: ["gerente", "administrador"] },
    { label: "Estoque", href: "est.html", icon: "img/est.svg", roles: ["gerente", "administrador"] },
    { label: "Financeiro", href: "finan.html", icon: "img/fin.svg", roles: ["gerente", "administrador"] },
    { label: "Relatórios", href: "rel.html", icon: "img/rel.svg", roles: ["gerente", "administrador"] },
    { label: "Usuários", href: "user.html", icon: "img/use.svg", roles: ["administrador"] }
  ];

  const currentPage = location.pathname.split("/").pop() || "rel.html";

  if (nav) {
    nav.innerHTML = tabs
      .filter(tab => tab.roles.includes(session.role))
      .map(tab => `
        <a class="nav-link ${tab.href === currentPage ? "active" : ""}" href="${tab.href}">
          <img src="${tab.icon}" alt="" aria-hidden="true">
          <span>${tab.label}</span>
        </a>
      `)
      .join("");
  }

  const navScrollKey = "frotaAG4NavScroll";

if (nav) {
  nav.scrollLeft = Number(sessionStorage.getItem(navScrollKey)) || 0;

  nav.addEventListener("scroll", () => {
    sessionStorage.setItem(navScrollKey, nav.scrollLeft);
  });
}

  function readArray(keys) {
    for (const key of keys) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(value)) return value;
      } catch {
        // Tenta a próxima chave.
      }
    }
    return [];
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function valueFrom(record, fields) {
    for (const field of fields) {
      if (record[field] !== undefined && record[field] !== null && record[field] !== "") {
        return record[field];
      }
    }
    return "";
  }

  function amountFrom(record, fields) {
    const value = valueFrom(record, fields);
    if (typeof value === "number") return value;

    const normalized = String(value)
      .replace(/[R$\s]/g, "")
      .replace(/\.(?=\d{3}(?:\D|$))/g, "")
      .replace(",", ".");

    const amount = Number(normalized);
    return Number.isFinite(amount) ? amount : 0;
  }

  function formatMoney(value) {
    return (Number(value) || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function getDate(record) {
    return valueFrom(record, ["date", "data", "dateAt", "createdAt"]);
  }

  function formatDate(value) {
    if (!value) return "Data não informada";
    const text = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const [year, month, day] = text.split("-");
      return `${day}/${month}/${year}`;
    }

    const date = new Date(text);
    return Number.isNaN(date.getTime())
      ? escapeHTML(text)
      : date.toLocaleDateString("pt-BR");
  }

  function vehicleText(record) {
  const vehicles = readArray(["frotaAG4Vehicles"]);
  const plate = valueFrom(record, ["vehiclePlate", "plate", "placa"]);
  const vehicleId = valueFrom(record, ["vehicleId"]);

  const vehicle = plate
    ? vehicles.find(item =>
        (item.plate || item.placa) === plate
      )
    : vehicles[Number(vehicleId)];

  if (vehicle) {
    return valueFrom(vehicle, ["name", "nome", "model", "modelo", "plate", "placa"]);
  }

  return plate || "Veículo não informado";
}

  function relatedName(storageKey, id, fields, fallback) {
  const items = readArray([storageKey]);
  const item = items[Number(id)];

  if (!item) return fallback;

  return valueFrom(item, fields) || fallback;
}

function fuelingVehicleText(record) {
  return relatedName(
    "frotaAG4Vehicles",
    record.vehicleId,
    ["name", "nome", "model", "modelo", "plate", "placa"],
    vehicleText(record)
  );
}

function fuelingDriverText(record) {
  return relatedName(
    "frotaAG4Drivers",
    record.driverId,
    ["name", "nome", "fullName", "driverName"],
    "Motorista não informado"
  );
}

  function renderRecords(containerId, emptyId, records, makeContent) {
    const container = document.querySelector(`#${containerId}`);
    const empty = document.querySelector(`#${emptyId}`);

    if (!container || !empty) return;

    const recent = [...records]
      .sort((a, b) => String(getDate(b)).localeCompare(String(getDate(a))))
      .slice(0, 5);

    container.innerHTML = recent.map(record =>
      `<article class="report-item">${makeContent(record)}</article>`
    ).join("");

    empty.hidden = records.length > 0;
  }

  const fuelings = readArray([
    "frotaAG4Fuelings",
    "frotaAG4Fuel",
    "frotaAG4Abastecimentos"
  ]);

  const revisions = readArray([
    "frotaAG4Revisions",
    "frotaAG4Revisions",
    "frotaAG4Revisoes"
  ]);

  const maintenances = readArray([
    "frotaAG4Maintenances",
    "frotaAG4Maintenance",
    "frotaAG4Manutencoes"
  ]);

  const financeEntries = readArray([
    "frotaAG4Finance",
    "frotaAG4Finances",
    "frotaAG4Lancamentos"
  ]);

  const expenses = financeEntries.filter(entry => {
    const type = String(valueFrom(entry, ["type", "tipo"])).toLowerCase();
    return type === "despesa" || type === "expense";
  });

  const fuelingTotal = fuelings.reduce((total, item) =>
  total + amountFrom(item, ["value", "cost", "amount", "valor", "total"]), 0
);

  const maintenanceTotal = maintenances.reduce((total, item) =>
    total + amountFrom(item, ["cost", "amount", "valor", "total"]), 0
  );

  const expenseTotal = expenses.reduce((total, item) =>
    total + amountFrom(item, ["amount", "cost", "valor", "total"]), 0
  );

  document.querySelector("#fuelingCount").textContent = fuelings.length;
  document.querySelector("#fuelingTotal").textContent =
    `Total: ${formatMoney(fuelingTotal)}`;

  document.querySelector("#revisionCount").textContent = revisions.length;
  document.querySelector("#revisionLatest").textContent = revisions.length
    ? `Última revisão: ${formatDate(getDate(
        [...revisions].sort((a, b) =>
          String(getDate(b)).localeCompare(String(getDate(a)))
        )[0]
      ))}`
    : "Nenhuma revisão registrada";

  document.querySelector("#maintenanceCount").textContent = maintenances.length;
  document.querySelector("#maintenanceTotal").textContent =
    `Custo: ${formatMoney(maintenanceTotal)}`;

  document.querySelector("#expenseCount").textContent = expenses.length;
  document.querySelector("#expenseTotal").textContent =
    `Total: ${formatMoney(expenseTotal)}`;

  renderRecords("fuelingList", "fuelingEmpty", fuelings, record => {
  const odometer = Number(record.odometer);

  return `
    <strong>${escapeHTML(fuelingVehicleText(record))}</strong>
    <span>${escapeHTML(formatDate(getDate(record)))}</span>
    <span>Quilometragem: ${
      Number.isFinite(odometer)
        ? `${odometer.toLocaleString("pt-BR")} km`
        : "Não informada"
    }</span>
  `;
});

  
  renderRecords("revisionList", "revisionEmpty", revisions, record => `
  <strong>${escapeHTML(vehicleText(record))}</strong>
  <span>${escapeHTML(formatDate(getDate(record)))}</span>
`);

  renderRecords("maintenanceList", "maintenanceEmpty", maintenances, record => `
  <strong>${escapeHTML(vehicleText(record))}</strong>
  <span>${escapeHTML(formatDate(getDate(record)))}</span>
`);
  renderRecords("expenseList", "expenseEmpty", expenses, record => `
    <strong>${escapeHTML(valueFrom(record, ["description", "descricao", "name"]) || "Despesa")}</strong>
    <span>${escapeHTML(formatDate(getDate(record)))}</span>
    <span>${escapeHTML(valueFrom(record, ["category", "categoria"]) || "")}</span>
    <span>Valor: ${formatMoney(amountFrom(record, ["amount", "cost", "valor", "total"]))}</span>
  `);

  const reportHome = document.querySelector("#reportHome");
  const historyView = document.querySelector("#historyView");
  const historyTitle = document.querySelector("#historyTitle");
  const historyList = document.querySelector("#historyList");
  const historyEmpty = document.querySelector("#historyEmpty");
  const historyVehicle = document.querySelector("#historyVehicle");
  const historyMonth = document.querySelector("#historyMonth");
  const historyFilters = document.querySelector("#historyFilters");
  const toggleFilters = document.querySelector("#toggleFilters");
  const vehicles = readArray(["frotaAG4Vehicles"]);

  function getVehicleIndex(record) {
    const id = record.vehicleId;
    if (id !== undefined && id !== null && id !== "") {
      const index = Number(id);
      if (Number.isInteger(index) && vehicles[index]) return index;
    }

    const plate = String(
      record.vehiclePlate ?? record.plate ?? record.placa ?? ""
    ).trim().toLowerCase();

    return plate
      ? vehicles.findIndex(vehicle =>
          String(vehicle.plate ?? vehicle.placa ?? "").trim().toLowerCase() === plate
        )
      : -1;
  }

  function getVehicleLabel(index) {
    const vehicle = vehicles[index];
    if (!vehicle) return "Veículo não identificado";

    const name = valueFrom(vehicle, ["name", "nome", "model", "modelo"]);
    const plate = valueFrom(vehicle, ["plate", "placa"]);
    return [name, plate].filter(Boolean).join(" — ") || `Veículo ${index + 1}`;
  }

  const stockItems = readArray(["frotaAG4Stock"]);

  const stockCount = document.querySelector("#stockCount");
  if (stockCount) stockCount.textContent = stockItems.length;

  function appliedItems(record) {
    const items = valueFrom(record, [
      "itemsApplied", "applied", "aplicados", "items", "itens"
    ]);

    if (Array.isArray(items)) {
      return items.map(item =>
        typeof item === "string"
          ? item
          : `${valueFrom(item, ["name", "nome", "item"]) || "Item"}${
              valueFrom(item, ["quantity", "quantityUsed", "quantidade", "qtd"])
                ? ` (${valueFrom(item, ["quantity", "quantityUsed", "quantidade", "qtd"])})`
                : ""
            }`
      ).join(", ");
    }

    return items || "—";
  }

  function locationText(record) {
    return valueFrom(record, [
      "location", "local", "workshop", "mechanic", "oficina", "mecanico"
    ]) || "—";
  }

    const historyTypes = {
    fuelings: {
      title: "Histórico de abastecimentos",
      records: fuelings,
      storageKeys: [
        "frotaAG4Fuelings",
        "frotaAG4Fuel",
        "frotaAG4Abastecimentos"
      ],
      columns: ["Data", "Veículo", "Local", "Alerta", "Ver", "Ações"],
      cells: record => [
        formatDate(getDate(record)),
        fuelingVehicleText(record),
        locationText(record),
        valueFrom(record, ["alert", "alerta"]) || "—",
        "Ver",
        "Ações"
      ]
    },

    revisions: {
      title: "Histórico de revisões",
      records: revisions,
      columns: [
        "Data", "Veículo", "Km da revisão", "Próxima revisão",
        "Descrição", "Local", "Aplicados", "Alerta"
      ],
      cells: record => [
        formatDate(getDate(record)),
        vehicleText(record),
        `${Number(valueFrom(record, ["odometer", "km", "kilometers"])) || 0} km`,
        `${Number(valueFrom(record, [
          "nextRevisionOdometer", "nextOdometer", "next", "proxima"
        ])) || 0} km`,
        valueFrom(record, [
          "description", "service", "observation", "observations",
          "descricao", "servico"
        ]) || "—",
        locationText(record),
        appliedItems(record),
        valueFrom(record, ["alert", "alerta"]) || "—"
      ]
    },

    maintenances: {
      title: "Histórico de manutenções",
      records: maintenances,
      columns: ["Data", "Veículo", "Km", "Serviço", "Local", "Custo"],
      cells: record => [
        formatDate(getDate(record)),
        vehicleText(record),
        `${Number(valueFrom(record, ["odometer", "km", "kilometers"])) || 0} km`,
        valueFrom(record, ["service", "description", "servico", "descricao"]) || "—",
        locationText(record),
        formatMoney(amountFrom(record, ["cost", "amount", "valor", "total"]))
      ]
    },

    stock: {
      title: "Histórico de estoque",
      records: stockItems,
      columns: ["Item", "ATD", "Mínimo", "Val Unit", "Situação"],
      cells: record => {
        const quantity = Number(record.quantity) || 0;
        const minimum = Number(record.minimum) || 0;

        return [
          record.name || "—",
          `${quantity.toLocaleString("pt-BR")} ${record.unit || ""}`.trim(),
          `${minimum.toLocaleString("pt-BR")} ${record.unit || ""}`.trim(),
          formatMoney(record.unitCost),
          quantity <= minimum ? "Estoque baixo" : "Disponível"
        ];
      }
    }
  };

    

  let selectedHistory = null;

  function selectedOptions(select) {
    return Array.from(select.selectedOptions, option => option.value);
  }

  function openHistory(type) {
    selectedHistory = historyTypes[type];
    const isStock = type === "stock";
    historyFilters.hidden = isStock;
    toggleFilters.hidden = isStock;
    if (!selectedHistory) return;

    historyTitle.textContent = selectedHistory.title;
    historyVehicle.innerHTML = vehicles.map((vehicle, index) =>
      `<option value="${index}">${escapeHTML(getVehicleLabel(index))}</option>`
    ).join("");

    const months = [...new Set(
      selectedHistory.records
        .map(record => String(getDate(record)).slice(0, 7))
        .filter(month => /^\d{4}-\d{2}$/.test(month))
    )].sort().reverse();

    historyMonth.innerHTML = months.map(month => {
      const [year, number] = month.split("-");
      return `<option value="${month}">${number}/${year}</option>`;
    }).join("");

    historyFilters.hidden = isStock;
    toggleFilters.setAttribute("aria-expanded", "false");
    reportHome.hidden = true;
    historyView.hidden = false;
    renderHistory();
    historyView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderHistory() {
    if (!selectedHistory) return;

    const chosenVehicles = selectedOptions(historyVehicle);
    const chosenMonths = selectedOptions(historyMonth);
    const isStock = selectedHistory === historyTypes.stock;

    const filtered = selectedHistory.records.filter(record => {
      if (isStock) return true;

      const vehicleIndex = getVehicleIndex(record);
      const month = String(getDate(record)).slice(0, 7);

      return (chosenVehicles.length === 0 ||
              chosenVehicles.includes(String(vehicleIndex))) &&
             (chosenMonths.length === 0 || chosenMonths.includes(month));
    });

    const rows = [...filtered]
  .sort((a, b) => String(getDate(b)).localeCompare(String(getDate(a))))
  .map(record => {
    const recordIndex = selectedHistory.records.indexOf(record);

    return `
      <tr>${selectedHistory.cells(record).map(cell => {
        if (selectedHistory === historyTypes.fuelings && cell === "Ver") {
          return `<td><button type="button" data-fueling-action="view"
                    data-index="${recordIndex}">Ver</button></td>`;
        }

        if (selectedHistory === historyTypes.fuelings && cell === "Ações") {
          return `<td><button type="button" data-fueling-action="delete"
                    data-index="${recordIndex}">Excluir</button></td>`;
        }

        return `<td>${escapeHTML(cell)}</td>`;
      }).join("")}</tr>
    `;
  }).join("");

    historyList.innerHTML = filtered.length ? `
      <div class="history-table-wrap">
        <table class="history-table">
          <thead>
            <tr>${selectedHistory.columns
              .map(column => `<th>${escapeHTML(column)}</th>`).join("")}</tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    ` : "";

    historyEmpty.hidden = filtered.length > 0;
  }

  historyList.addEventListener("click", event => {
    const button = event.target.closest("[data-fueling-action]");
    if (!button || selectedHistory !== historyTypes.fuelings) return;
  
    const record = fuelings[Number(button.dataset.index)];
    if (!record) return;
  
    if (button.dataset.fuelingAction === "view") {
      const details = [
        `Veículo: ${fuelingVehicleText(record)}`,
        `Motorista: ${fuelingDriverText(record)}`,
        `Data: ${formatDate(getDate(record))}`,
        `Litros: ${valueFrom(record, ["liters", "litros"]) || "—"}`,
        `Valor: ${formatMoney(amountFrom(record, ["value", "cost", "amount", "valor", "total"]))}`,
        `Quilometragem: ${valueFrom(record, ["odometer", "km"]) || "—"}`,
        `Local: ${locationText(record)}`,
        `Alerta: ${valueFrom(record, ["alert", "alerta"]) || "—"}`
      ];
  
      alert(details.join("\n"));
      return;
    }
  
    if (confirm("Deseja excluir este abastecimento?")) {
      const storageKey = selectedHistory.storageKeys.find(key => {
        try {
          const saved = JSON.parse(localStorage.getItem(key) || "null");
          return Array.isArray(saved) &&
            saved.some(item => item === fuelings[Number(button.dataset.index)]);
        } catch {
          return false;
        }
      });
      
      if (!storageKey) {
        alert("Não foi possível localizar os dados para excluir.");
        return;
      }
      
      fuelings.splice(Number(button.dataset.index), 1);
      localStorage.setItem(storageKey, JSON.stringify(fuelings));
      document.querySelector("#fuelingCount").textContent = fuelings.length;
      
      const updatedTotal = fuelings.reduce((total, item) =>
        total + amountFrom(item, ["value", "cost", "amount", "valor", "total"]), 0
      );
      
      document.querySelector("#fuelingTotal").textContent =
        `Total: ${formatMoney(updatedTotal)}`;
      
      renderHistory();
    }
  });
  document.querySelectorAll("[data-history]").forEach(card => {
    card.addEventListener("click", () => openHistory(card.dataset.history));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openHistory(card.dataset.history);
      }
    });
  });

  toggleFilters.addEventListener("click", () => {
    historyFilters.hidden = !historyFilters.hidden;
    toggleFilters.setAttribute("aria-expanded", String(!historyFilters.hidden));
  });

  historyVehicle.addEventListener("change", renderHistory);
  historyMonth.addEventListener("change", renderHistory);

  document.querySelector("#clearHistoryFilters").addEventListener("click", () => {
    Array.from(historyVehicle.options).forEach(option => option.selected = false);
    Array.from(historyMonth.options).forEach(option => option.selected = false);
    renderHistory();
  });

  document.querySelector("#exportHistoryPdf").addEventListener("click", () => {
    window.print();
  });

  document.querySelector("#backToReports").addEventListener("click", () => {
    historyView.hidden = true;
    reportHome.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  logoutButton?.addEventListener("click", () => {
    localStorage.removeItem("frotaAG4Session");
    window.location.href = "index.html";
  });
}
