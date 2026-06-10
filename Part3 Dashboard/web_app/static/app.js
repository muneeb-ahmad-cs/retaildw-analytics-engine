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

    // Setup AI Chat listener
    const chatInput = document.getElementById("chat-input");
    const sendBtn = document.getElementById("send-btn");

    sendBtn.addEventListener("click", submitChat);
    chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            submitChat();
        }
    });

    // Search Category explorer
    const searchInput = document.getElementById("pivot-search");
    searchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        const rows = document.querySelectorAll("#pivot-tbody tr");
        rows.forEach(row => {
            const cat = row.cells[0].textContent.toLowerCase();
            if (cat.includes(query)) {
                row.style.display = "";
            } else {
                row.style.display = "none";
            }
        });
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

            // 2. Populate Explorer Table
            populateExplorerTable(data.top_categories);

            // 3. Build charts for any cards that are already visible in the viewport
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
// POPULATE & SORT EXPLORER TABLE
// ─────────────────────────────────────────
function populateExplorerTable(data) {
    const tbody = document.getElementById("pivot-tbody");
    tbody.innerHTML = "";

    // Sort and compile data
    for (let i = 0; i < data.labels.length; i++) {
        const tr = document.createElement("tr");

        // Profit margin calculation for styling
        const rev = data.revenue[i];
        const marg = data.margin[i];
        const pct = rev > 0 ? ((marg / rev) * 100).toFixed(1) : 0.0;

        tr.innerHTML = `
            <td style="font-weight: 500; color: var(--text-primary);">${data.labels[i]}</td>
            <td>${formatCurrency(rev)}</td>
            <td>${formatCurrency(marg)}</td>
            <td>
                <span style="color: ${pct > 40 ? '#10b981' : '#f59e0b'}; font-weight: 600;">
                    ${pct}%
                </span>
            </td>
        `;
        tbody.appendChild(tr);
    }
}

// Table sort logic
function sortTable(n) {
    const table = document.getElementById("pivot-table");
    let rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
    switching = true;
    dir = "desc"; // Default desc

    while (switching) {
        switching = false;
        rows = table.rows;
        for (i = 1; i < (rows.length - 1); i++) {
            shouldSwitch = false;
            x = rows[i].getElementsByTagName("TD")[n];
            y = rows[i + 1].getElementsByTagName("TD")[n];

            // Clean value for numeric comparison
            let valX = x.textContent.replace(/[\$,%]/g, "").trim();
            let valY = y.textContent.replace(/[\$,%]/g, "").trim();

            // Parse values
            let numX = parseFloat(valX);
            let numY = parseFloat(valY);

            if (isNaN(numX)) {
                // String comparison
                valX = x.textContent.toLowerCase();
                valY = y.textContent.toLowerCase();
                if (dir == "asc" && valX > valY) {
                    shouldSwitch = true; break;
                } else if (dir == "desc" && valX < valY) {
                    shouldSwitch = true; break;
                }
            } else {
                // Numeric comparison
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
