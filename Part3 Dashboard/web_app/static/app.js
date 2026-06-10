// Global Chart.js Tooltip defaults for SaaS Light Mode
Chart.defaults.plugins.tooltip.backgroundColor = '#ffffff';
Chart.defaults.plugins.tooltip.titleColor = '#0f172a';
Chart.defaults.plugins.tooltip.bodyColor = '#334155';
Chart.defaults.plugins.tooltip.borderColor = '#e2e8f0';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.titleFont.family = 'Outfit';
Chart.defaults.plugins.tooltip.titleFont.size = 12;
Chart.defaults.plugins.tooltip.titleFont.weight = '600';
Chart.defaults.plugins.tooltip.bodyFont.family = 'Inter';
Chart.defaults.plugins.tooltip.bodyFont.size = 12;
Chart.defaults.plugins.tooltip.usePointStyle = true;
Chart.defaults.plugins.tooltip.boxPadding = 6;

document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize scroll observers immediately so static layouts and top cards fade/slide in without lag
    initScrollAnimations();

    // 2. Load Dashboard Data
    fetchDashboardData();
    
    // 3. Load Interactive Pivot Board Data
    fetchPivotData(true);

    // Setup AI Chat listener
    const chatInput = document.getElementById("chat-input");
    const sendBtn = document.getElementById("send-btn");

    sendBtn.addEventListener("click", submitChat);
    chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            submitChat();
        }
    });
});

let dashboardCharts = {};
let dashboardData = null;

// ─────────────────────────────────────────
// FETCH DASHBOARD METRICS & CHARTS DATA
// ─────────────────────────────────────────
function fetchDashboardData() {
    fetch("/api/data")
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                console.error("Failed to load dashboard data:", data.error);
                return;
            }

            // Save data globally
            dashboardData = data;

            // 1. Populate KPIs
            document.getElementById("kpi-total-revenue").textContent = formatCurrency(data.kpis.total_revenue);
            document.getElementById("kpi-total-margin").textContent = formatCurrency(data.kpis.total_margin);
            document.getElementById("kpi-total-orders").textContent = data.kpis.total_orders.toLocaleString();
            document.getElementById("kpi-avg-order-value").textContent = formatCurrency(data.kpis.avg_order_value);

            // 2. Build charts for any cards that are already visible in the viewport
            triggerVisibleChartBuilds();
        })
        .catch(err => {
            console.error("Error fetching dashboard data:", err);
        });
}

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries, observerInstance) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                el.classList.add("visible");

                // If data is already fetched, build the chart right now
                if (dashboardData) {
                    triggerChartBuild(el);
                }

                observerInstance.unobserve(el);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: "0px 0px -20px 0px"
    });

    // Observe all elements marked for scroll-based animation
    document.querySelectorAll(".animate-on-scroll").forEach(el => {
        observer.observe(el);
    });
}

// Helper to trigger specific chart builds based on card classes
function triggerChartBuild(el) {
    if (el.classList.contains("trend-card") && !dashboardCharts.daily) {
        setTimeout(() => buildDailyChart(dashboardData.daily_trends), 100);
    } else if (el.classList.contains("category-card") && !dashboardCharts.category) {
        setTimeout(() => buildCategoryChart(dashboardData.top_categories), 100);
    } else if (el.classList.contains("competitor-card") && !dashboardCharts.competitor) {
        setTimeout(() => buildCompetitorChart(dashboardData.competitor_index), 100);
    } else if (el.classList.contains("segment-card") && !dashboardCharts.segment) {
        setTimeout(() => buildSegmentChart(dashboardData.customer_segments), 100);
    }
}

// Build charts for any visible cards when the API returns data
function triggerVisibleChartBuilds() {
    document.querySelectorAll(".animate-on-scroll.visible").forEach(el => {
        triggerChartBuild(el);
    });
}

function formatCurrency(val) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
}

// ─────────────────────────────────────────
// BUILD CHARTS (Chart.js)
// ─────────────────────────────────────────

function buildDailyChart(data) {
    const ctx = document.getElementById("dailyRevenueChart").getContext("2d");

    // Create gradient fills
    const revGradient = ctx.createLinearGradient(0, 0, 0, 250);
    revGradient.addColorStop(0, "rgba(59, 130, 246, 0.25)");
    revGradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    const marginGradient = ctx.createLinearGradient(0, 0, 0, 250);
    marginGradient.addColorStop(0, "rgba(16, 185, 129, 0.2)");
    marginGradient.addColorStop(1, "rgba(16, 185, 129, 0.0)");

    dashboardCharts.daily = new Chart(ctx, {
        type: "line",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Revenue",
                    data: data.revenue,
                    borderColor: "#3b82f6",
                    borderWidth: 2.5,
                    fill: true,
                    backgroundColor: revGradient,
                    tension: 0.35,
                    pointRadius: 0,
                    pointHoverRadius: 4
                },
                {
                    label: "Margin",
                    data: data.margin,
                    borderColor: "#10b981",
                    borderWidth: 2.5,
                    fill: true,
                    backgroundColor: marginGradient,
                    tension: 0.35,
                    pointRadius: 0,
                    pointHoverRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: "index",
                intersect: false
            },
            animation: {
                duration: 1800,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: { labels: { color: "#475569", font: { family: "Inter", size: 11, weight: 'bold' } } }
            },
            scales: {
                x: { grid: { color: "rgba(15, 23, 42, 0.02)" }, ticks: { color: "#64748b", font: { size: 10 } } },
                y: { grid: { color: "rgba(15, 23, 42, 0.02)" }, ticks: { color: "#64748b", font: { size: 10 } } }
            }
        }
    });
}

function buildCategoryChart(data) {
    const ctx = document.getElementById("categoryChart").getContext("2d");
    dashboardCharts.category = new Chart(ctx, {
        type: "bar",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Revenue",
                    data: data.revenue,
                    backgroundColor: "#3b82f6",
                    borderRadius: 6
                },
                {
                    label: "Margin",
                    data: data.margin,
                    backgroundColor: "#10b981",
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1800,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: { labels: { color: "#475569", font: { family: "Inter", size: 11, weight: 'bold' } } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: "#64748b", font: { size: 10 } } },
                y: { grid: { color: "rgba(15, 23, 42, 0.02)" }, ticks: { color: "#64748b", font: { size: 10 } } }
            }
        }
    });
}

function buildCompetitorChart(data) {
    const ctx = document.getElementById("competitorChart").getContext("2d");
    dashboardCharts.competitor = new Chart(ctx, {
        type: "bar",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Our Avg",
                    data: data.our_avg,
                    backgroundColor: "#3b82f6",
                    borderRadius: 6
                },
                {
                    label: "Competitor Avg",
                    data: data.competitor_avg,
                    backgroundColor: "#fb923c",
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1800,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: { labels: { color: "#475569", font: { family: "Inter", size: 11, weight: 'bold' } } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: "#64748b", font: { size: 10 } } },
                y: { grid: { color: "rgba(15, 23, 42, 0.02)" }, ticks: { color: "#64748b", font: { size: 10 } } }
            }
        }
    });
}

function buildSegmentChart(data) {
    const ctx = document.getElementById("segmentChart").getContext("2d");
    dashboardCharts.segment = new Chart(ctx, {
        type: "bar",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Revenue ($)",
                    data: data.revenue,
                    backgroundColor: "#8b5cf6",
                    borderRadius: 6,
                    yAxisID: "y"
                },
                {
                    label: "Orders (Count)",
                    data: data.orders,
                    backgroundColor: "#f97316",
                    borderRadius: 6,
                    yAxisID: "y1"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1800,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: { labels: { color: "#475569", font: { family: "Inter", size: 11, weight: 'bold' } } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: "#64748b", font: { size: 10 } } },
                y: {
                    type: "linear",
                    display: true,
                    position: "left",
                    grid: { color: "rgba(15, 23, 42, 0.02)" },
                    ticks: {
                        color: "#64748b",
                        font: { size: 10 },
                        callback: function(value) {
                            if (value >= 1e6) return '$' + (value / 1e6).toFixed(1) + 'M';
                            if (value >= 1e3) return '$' + (value / 1e3).toFixed(0) + 'K';
                            return '$' + value;
                        }
                    },
                    title: {
                        display: true,
                        text: "Revenue ($)",
                        color: "#475569",
                        font: { family: "Inter", size: 10, weight: "bold" }
                    }
                },
                y1: {
                    type: "linear",
                    display: true,
                    position: "right",
                    grid: { drawOnChartArea: false }, // avoid overlapping grid lines
                    ticks: {
                        color: "#64748b",
                        font: { size: 10 },
                        callback: function(value) {
                            if (value >= 1e3) return (value / 1e3).toFixed(0) + 'K';
                            return value;
                        }
                    },
                    title: {
                        display: true,
                        text: "Orders Count",
                        color: "#475569",
                        font: { family: "Inter", size: 10, weight: "bold" }
                    }
                }
            }
        }
    });
}

// ─────────────────────────────────────────
// INTERACTIVE PIVOT VIEW ENGINE (SERVER-SIDE AGGREGATION)
// ─────────────────────────────────────────
let pivotRawData = [];
let pivotRows = "CATEGORY";
let pivotCols = "NONE";
let pivotMetric = "REVENUE";
let pivotFilters = {
    CATEGORY: {},
    SEGMENT: {},
    CHANNEL: {},
    YEAR: {}
};
let isFilterMetaLoaded = false;

function fetchPivotData(isInitial = false) {
    const tbody = document.getElementById("pivot-tbody");
    if (tbody) {
        tbody.innerHTML = `<tr><td colspan="100%" style="text-align: center; padding: 2rem; color: var(--text-muted);">
            <i class="fa-solid fa-spinner fa-spin" style="margin-right: 0.5rem;"></i> Running Snowflake aggregation query...
        </td></tr>`;
    }

    let url = `/api/pivot?row=${pivotRows}&col=${pivotCols}&metric=${pivotMetric}`;
    
    if (isInitial || !isFilterMetaLoaded) {
        url += "&meta=true";
    }

    const activeCats = Object.keys(pivotFilters.CATEGORY).filter(k => pivotFilters.CATEGORY[k]);
    const totalCats = Object.keys(pivotFilters.CATEGORY);
    if (activeCats.length > 0 && activeCats.length < totalCats.length) {
        url += `&categories=${encodeURIComponent(activeCats.join(","))}`;
    } else if (activeCats.length === 0 && totalCats.length > 0) {
        url += `&categories=__NONE__`;
    }

    const activeSegs = Object.keys(pivotFilters.SEGMENT).filter(k => pivotFilters.SEGMENT[k]);
    const totalSegs = Object.keys(pivotFilters.SEGMENT);
    if (activeSegs.length > 0 && activeSegs.length < totalSegs.length) {
        url += `&segments=${encodeURIComponent(activeSegs.join(","))}`;
    } else if (activeSegs.length === 0 && totalSegs.length > 0) {
        url += `&segments=__NONE__`;
    }

    const activeChans = Object.keys(pivotFilters.CHANNEL).filter(k => pivotFilters.CHANNEL[k]);
    const totalChans = Object.keys(pivotFilters.CHANNEL);
    if (activeChans.length > 0 && activeChans.length < totalChans.length) {
        url += `&channels=${encodeURIComponent(activeChans.join(","))}`;
    } else if (activeChans.length === 0 && totalChans.length > 0) {
        url += `&channels=__NONE__`;
    }

    const activeYears = Object.keys(pivotFilters.YEAR).filter(k => pivotFilters.YEAR[k]);
    const totalYears = Object.keys(pivotFilters.YEAR);
    if (activeYears.length > 0 && activeYears.length < totalYears.length) {
        url += `&years=${encodeURIComponent(activeYears.join(","))}`;
    } else if (activeYears.length === 0 && totalYears.length > 0) {
        url += `&years=__NONE__`;
    }

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                console.error("Failed to fetch pivot data:", data.error);
                if (tbody) {
                    tbody.innerHTML = `<tr><td colspan="100%" style="text-align: center; padding: 2rem; color: #ef4444;">
                        <i class="fa-solid fa-triangle-exclamation" style="margin-right: 0.5rem;"></i> Error: ${data.error}
                    </td></tr>`;
                }
                return;
            }

            pivotRawData = data.results;

            if (data.metadata) {
                populatePivotFiltersDropdowns(data.metadata);
                isFilterMetaLoaded = true;
            }

            renderPivotBoard();
            
            if (isInitial) {
                setupPivotListeners();
            }
        })
        .catch(err => {
            console.error("Error loading pivot data:", err);
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="100%" style="text-align: center; padding: 2rem; color: #ef4444;">
                    <i class="fa-solid fa-circle-exclamation" style="margin-right: 0.5rem;"></i> Connection error to Snowflake server.
                </td></tr>`;
            }
        });
}

function populatePivotFiltersDropdowns(meta) {
    const catContainer = document.getElementById("filter-list-category");
    const segContainer = document.getElementById("filter-list-segment");
    const chanContainer = document.getElementById("filter-list-channel");
    const yearContainer = document.getElementById("filter-list-year");

    catContainer.innerHTML = "";
    segContainer.innerHTML = "";
    chanContainer.innerHTML = "";
    yearContainer.innerHTML = "";

    meta.categories.forEach(cat => {
        pivotFilters.CATEGORY[cat] = true;
        createFilterCheckbox(catContainer, "CATEGORY", cat);
    });

    meta.segments.forEach(seg => {
        pivotFilters.SEGMENT[seg] = true;
        createFilterCheckbox(segContainer, "SEGMENT", seg);
    });

    meta.channels.forEach(chan => {
        pivotFilters.CHANNEL[chan] = true;
        createFilterCheckbox(chanContainer, "CHANNEL", chan);
    });

    meta.years.forEach(year => {
        pivotFilters.YEAR[year] = true;
        createFilterCheckbox(yearContainer, "YEAR", year);
    });
}

function createFilterCheckbox(container, field, value) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.dataset.field = field;
    checkbox.dataset.value = value;

    checkbox.addEventListener("change", (e) => {
        pivotFilters[field][value] = e.target.checked;
        updateActiveFilterBadge();
        fetchPivotData();
    });

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(` ${value}`));
    container.appendChild(label);
}

function updateActiveFilterBadge() {
    let unselectedCount = 0;
    Object.keys(pivotFilters).forEach(field => {
        Object.keys(pivotFilters[field]).forEach(val => {
            if (!pivotFilters[field][val]) {
                unselectedCount++;
            }
        });
    });

    const badge = document.getElementById("active-filter-count");
    if (unselectedCount > 0) {
        badge.textContent = unselectedCount;
        badge.classList.remove("hidden");
    } else {
        badge.classList.add("hidden");
    }
}

function setupPivotListeners() {
    document.getElementById("pivot-row-select").addEventListener("change", (e) => {
        pivotRows = e.target.value;
        fetchPivotData();
    });

    document.getElementById("pivot-col-select").addEventListener("change", (e) => {
        pivotCols = e.target.value;
        fetchPivotData();
    });

    document.getElementById("pivot-metric-select").addEventListener("change", (e) => {
        pivotMetric = e.target.value;
        fetchPivotData();
    });

    // Toggle Filter Drawer
    const toggleFilterBtn = document.getElementById("toggle-filter-btn");
    const filterDrawer = document.getElementById("pivot-filter-drawer");
    toggleFilterBtn.addEventListener("click", () => {
        filterDrawer.classList.toggle("hidden");
    });

    // Clear All Filters
    document.getElementById("clear-all-filters").addEventListener("click", () => {
        const checkboxes = document.querySelectorAll("#pivot-filter-drawer input[type='checkbox']");
        checkboxes.forEach(cb => {
            cb.checked = false;
            const field = cb.dataset.field;
            const value = cb.dataset.value;
            pivotFilters[field][value] = false;
        });
        updateActiveFilterBadge();
        fetchPivotData();
    });

    // Reset Layout
    document.getElementById("reset-pivot-btn").addEventListener("click", () => {
        document.getElementById("pivot-row-select").value = "CATEGORY";
        document.getElementById("pivot-col-select").value = "NONE";
        document.getElementById("pivot-metric-select").value = "REVENUE";
        pivotRows = "CATEGORY";
        pivotCols = "NONE";
        pivotMetric = "REVENUE";

        const checkboxes = document.querySelectorAll("#pivot-filter-drawer input[type='checkbox']");
        checkboxes.forEach(cb => {
            cb.checked = true;
            const field = cb.dataset.field;
            const value = cb.dataset.value;
            pivotFilters[field][value] = true;
        });
        updateActiveFilterBadge();
        fetchPivotData();
    });

    // CSV Export
    document.getElementById("export-csv-btn").addEventListener("click", exportPivotToCSV);

    // Search Row Explorer
    const searchInput = document.getElementById("pivot-search");
    searchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        const rows = document.querySelectorAll("#pivot-tbody tr");
        rows.forEach(row => {
            if (row.classList.contains("pivot-grand-total")) return;
            const rowLabel = row.cells[0].textContent.toLowerCase();
            if (rowLabel.includes(query)) {
                row.style.display = "";
            } else {
                row.style.display = "none";
            }
        });
    });
}

function renderPivotBoard() {
    const hasColumns = pivotCols !== "NONE";
    const uniqueRows = new Set();
    const uniqueCols = new Set();

    pivotRawData.forEach(row => {
        const rVal = row.ROW_VAL !== null && row.ROW_VAL !== undefined ? String(row.ROW_VAL) : "N/A";
        uniqueRows.add(rVal);
        
        if (hasColumns) {
            const cVal = row.COL_VAL !== null && row.COL_VAL !== undefined ? String(row.COL_VAL) : "N/A";
            uniqueCols.add(cVal);
        }
    });

    const sortedRowVals = Array.from(uniqueRows).sort();
    const sortedColVals = Array.from(uniqueCols).sort();

    // Map query results to access via [rowVal][colVal]
    const dataMap = {};
    sortedRowVals.forEach(r => {
        dataMap[r] = {};
        if (hasColumns) {
            sortedColVals.forEach(c => {
                dataMap[r][c] = 0;
            });
        } else {
            dataMap[r]["VALUE"] = 0;
        }
    });

    pivotRawData.forEach(row => {
        const rVal = row.ROW_VAL !== null && row.ROW_VAL !== undefined ? String(row.ROW_VAL) : "N/A";
        const val = parseFloat(row.METRIC_VAL) || 0;
        
        if (hasColumns) {
            const cVal = row.COL_VAL !== null && row.COL_VAL !== undefined ? String(row.COL_VAL) : "N/A";
            if (dataMap[rVal] && dataMap[rVal][cVal] !== undefined) {
                dataMap[rVal][cVal] = val;
            }
        } else {
            if (dataMap[rVal]) {
                dataMap[rVal]["VALUE"] = val;
            }
        }
    });

    const thead = document.getElementById("pivot-thead");
    const tbody = document.getElementById("pivot-tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";

    if (sortedRowVals.length === 0) {
        tbody.innerHTML = `<tr><td colspan="100%" style="text-align: center; padding: 2rem; color: var(--text-muted);">
            No records found for active filters.
        </td></tr>`;
        document.getElementById("pivot-row-count").textContent = `Showing 0 rows`;
        
        if (dashboardCharts.pivot) {
            dashboardCharts.pivot.destroy();
            dashboardCharts.pivot = null;
        }
        return;
    }

    const headerTr = document.createElement("tr");
    const firstTh = document.createElement("th");
    firstTh.textContent = pivotRows.replace("_", " ");
    firstTh.onclick = () => sortTable(0);
    headerTr.appendChild(firstTh);

    if (hasColumns) {
        sortedColVals.forEach((colVal, idx) => {
            const th = document.createElement("th");
            th.textContent = colVal;
            th.onclick = () => sortTable(idx + 1);
            headerTr.appendChild(th);
        });
        const totalTh = document.createElement("th");
        totalTh.textContent = "Grand Total";
        totalTh.onclick = () => sortTable(sortedColVals.length + 1);
        headerTr.appendChild(totalTh);
    } else {
        const valTh = document.createElement("th");
        valTh.textContent = pivotMetric.replace("_", " ");
        valTh.onclick = () => sortTable(1);
        headerTr.appendChild(valTh);
    }
    thead.appendChild(headerTr);

    const colTotals = {};
    if (hasColumns) {
        sortedColVals.forEach(c => colTotals[c] = 0);
    }
    let grandTotalSum = 0;

    sortedRowVals.forEach(rowVal => {
        const tr = document.createElement("tr");
        const rowLabelTd = document.createElement("td");
        rowLabelTd.style.fontWeight = "500";
        rowLabelTd.style.color = "var(--text-primary)";
        rowLabelTd.textContent = rowVal;
        tr.appendChild(rowLabelTd);

        let rowTotalSum = 0;

        if (hasColumns) {
            sortedColVals.forEach(colVal => {
                const val = dataMap[rowVal][colVal] || 0;
                rowTotalSum += val;
                colTotals[colVal] += val;

                const td = document.createElement("td");
                td.textContent = formatMetricValue(val, pivotMetric);
                tr.appendChild(td);
            });

            grandTotalSum += rowTotalSum;
            const rowTotalTd = document.createElement("td");
            rowTotalTd.className = "pivot-total-cell";
            rowTotalTd.textContent = formatMetricValue(rowTotalSum, pivotMetric);
            tr.appendChild(rowTotalTd);
        } else {
            const val = dataMap[rowVal]["VALUE"] || 0;
            grandTotalSum += val;

            const td = document.createElement("td");
            td.textContent = formatMetricValue(val, pivotMetric);
            tr.appendChild(td);
        }

        tbody.appendChild(tr);
    });

    const totalTr = document.createElement("tr");
    totalTr.className = "pivot-grand-total";
    
    const totalLabelTd = document.createElement("td");
    totalLabelTd.textContent = "Grand Total";
    totalTr.appendChild(totalLabelTd);

    if (hasColumns) {
        sortedColVals.forEach(colVal => {
            const td = document.createElement("td");
            td.textContent = formatMetricValue(colTotals[colVal], pivotMetric);
            totalTr.appendChild(td);
        });
    }

    const grandTotalTd = document.createElement("td");
    grandTotalTd.textContent = formatMetricValue(grandTotalSum, pivotMetric);
    totalTr.appendChild(grandTotalTd);
    tbody.appendChild(totalTr);

    document.getElementById("pivot-row-count").textContent = `Showing ${sortedRowVals.length} rows`;

    renderPivotChart(sortedRowVals, sortedColVals, dataMap, hasColumns);
}

function formatMetricValue(val, metric) {
    if (metric === "REVENUE" || metric === "MARGIN") {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
    }
    return val.toLocaleString();
}

function renderPivotChart(sortedRowVals, sortedColVals, dataMap, hasColumns) {
    const ctx = document.getElementById("pivotChart").getContext("2d");

    if (dashboardCharts.pivot) {
        dashboardCharts.pivot.destroy();
    }

    let datasets = [];
    const metricLabel = document.getElementById("pivot-metric-select").options[document.getElementById("pivot-metric-select").selectedIndex].text;

    const colorPalette = [
        "#3b82f6", // Blue
        "#10b981", // Green
        "#8b5cf6", // Purple
        "#fb923c", // Orange
        "#ec4899", // Pink
        "#f59e0b", // Yellow
        "#06b6d4", // Cyan
        "#14b8a6", // Teal
    ];

    if (hasColumns) {
        sortedColVals.forEach((colVal, idx) => {
            const data = sortedRowVals.map(rowVal => dataMap[rowVal][colVal] || 0);
            datasets.push({
                label: colVal,
                data: data,
                backgroundColor: colorPalette[idx % colorPalette.length],
                borderRadius: 4
            });
        });
    } else {
        const data = sortedRowVals.map(rowVal => dataMap[rowVal]["VALUE"] || 0);
        datasets.push({
            label: metricLabel,
            data: data,
            backgroundColor: "#3b82f6",
            borderRadius: 6
        });
    }

    dashboardCharts.pivot = new Chart(ctx, {
        type: "bar",
        data: {
            labels: sortedRowVals,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1000,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: {
                    display: hasColumns,
                    position: "top",
                    labels: { color: "#475569", font: { family: "Inter", size: 10, weight: '600' } }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            label += formatMetricValue(context.parsed.y, pivotMetric);
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#64748b", font: { size: 9, family: "Inter" } }
                },
                y: {
                    grid: { color: "rgba(15, 23, 42, 0.03)" },
                    ticks: {
                        color: "#64748b",
                        font: { size: 9, family: "Inter" },
                        callback: function(value) {
                            if (pivotMetric === "REVENUE" || pivotMetric === "MARGIN") {
                                if (value >= 1e6) return '$' + (value / 1e6).toFixed(1) + 'M';
                                if (value >= 1e3) return '$' + (value / 1e3).toFixed(0) + 'K';
                                return '$' + value;
                            }
                            return value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

function exportPivotToCSV() {
    const table = document.getElementById("pivot-table");
    let csv = [];
    
    for (let i = 0; i < table.rows.length; i++) {
        let row = [], cols = table.rows[i].cells;
        
        for (let j = 0; j < cols.length; j++) {
            let val = cols[j].textContent.trim();
            if (val.indexOf(',') >= 0 || val.indexOf('\n') >= 0) {
                val = '"' + val.replace(/"/g, '""') + '"';
            }
            row.push(val);
        }
        csv.push(row.join(","));
    }
    
    const csvContent = "data:text/csv;charset=utf-8," + csv.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    
    const rowName = pivotRows.toLowerCase();
    const colName = pivotCols.toLowerCase();
    const metricName = pivotMetric.toLowerCase();
    
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `retail_pivot_${rowName}_by_${colName}_${metricName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Table sort logic (ignoring grand total row)
function sortTable(n) {
    const table = document.getElementById("pivot-table");
    let rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
    switching = true;
    dir = "desc";

    while (switching) {
        switching = false;
        rows = table.rows;
        for (i = 1; i < (rows.length - 2); i++) {
            shouldSwitch = false;
            x = rows[i].getElementsByTagName("TD")[n];
            y = rows[i + 1].getElementsByTagName("TD")[n];

            if (!x || !y) continue;

            let valX = x.textContent.replace(/[\$,%]/g, "").trim();
            let valY = y.textContent.replace(/[\$,%]/g, "").trim();

            let numX = parseFloat(valX);
            let numY = parseFloat(valY);

            if (isNaN(numX)) {
                valX = x.textContent.toLowerCase();
                valY = y.textContent.toLowerCase();
                if (dir == "asc" && valX > valY) {
                    shouldSwitch = true; break;
                } else if (dir == "desc" && valX < valY) {
                    shouldSwitch = true; break;
                }
            } else {
                if (dir == "asc" && numX > numY) {
                    shouldSwitch = true; break;
                } else if (dir == "desc" && numX < numY) {
                    shouldSwitch = true; break;
                }
            }
        }
        if (shouldSwitch) {
            rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
            switching = true;
            switchcount++;
        } else {
            if (switchcount == 0 && dir == "desc") {
                dir = "asc";
                switching = true;
            }
        }
    }
}

// ─────────────────────────────────────────
// SUBMIT CHAT QUESTION TO BACKEND (Gemini)
// ─────────────────────────────────────────
function submitChat() {
    const input = document.getElementById("chat-input");
    const query = input.value.trim();

    if (!query) return;

    // Show loading indicator, clear old outputs
    document.getElementById("ai-loading").classList.remove("hidden");
    document.getElementById("ai-output").classList.add("hidden");
    document.getElementById("ai-error").classList.add("hidden");

    fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query })
    })
        .then(res => res.json())
        .then(data => {
            document.getElementById("ai-loading").classList.add("hidden");

            if (!data.success) {
                // Render error
                document.getElementById("error-message").textContent = data.error;
                document.getElementById("ai-error").classList.remove("hidden");
                if (data.query) {
                    // If SQL failed during execution, show query
                    document.getElementById("ai-output").classList.remove("hidden");
                    document.getElementById("generated-sql").textContent = data.query;
                }
                return;
            }

            // Show SQL query block
            document.getElementById("ai-output").classList.remove("hidden");
            document.getElementById("generated-sql").textContent = data.query;

            // Render result table
            renderQueryResults(data.columns, data.results);
        })
        .catch(err => {
            document.getElementById("ai-loading").classList.add("hidden");
            document.getElementById("error-message").textContent = "Connection refused or server timeout.";
            document.getElementById("ai-error").classList.remove("hidden");
            console.error(err);
        });
}

// Render execution result table
function renderQueryResults(columns, results) {
    const thead = document.getElementById("results-thead");
    const tbody = document.getElementById("results-tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";

    if (results.length === 0) {
        thead.innerHTML = "<tr><th>Query ran successfully but returned 0 rows.</th></tr>";
        return;
    }

    // Build headers
    const trHead = document.createElement("tr");
    columns.forEach(col => {
        const th = document.createElement("th");
        th.textContent = col;
        trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    // Build body rows
    results.forEach(row => {
        const tr = document.createElement("tr");
        columns.forEach(col => {
            const td = document.createElement("td");
            let val = row[col];

            // Format currency fields
            if (typeof val === 'number') {
                if (col.includes("REVENUE") || col.includes("PRICE") || col.includes("COST") || col.includes("MARGIN") || col.includes("DELTA") || col.includes("VALUE")) {
                    td.textContent = formatCurrency(val);
                } else {
                    td.textContent = val.toLocaleString();
                }
            } else {
                td.textContent = val !== null ? val : "NULL";
            }

            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
}

function copySQL() {
    const code = document.getElementById("generated-sql").textContent;
    navigator.clipboard.writeText(code).then(() => {
        alert("SQL query copied to clipboard!");
    });
}
