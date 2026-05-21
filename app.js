/* ==========================================================================
   PREMIUM KOREAN STOCK DASHBOARD SCRIPT
   Core Engine: Data Simulation, LocalStorage, Search & Interactive Charts
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // 1. Mock Stock Master Database
  const STOCKS_DATABASE = [
    { code: "005930", name: "삼성전자", basePrice: 74500, type: "kospi", category: "반도체 대장주" },
    { code: "000660", name: "SK하이닉스", basePrice: 191200, type: "kospi", category: "반도체/AI메모리" },
    { code: "373220", name: "LG에너지솔루션", basePrice: 372000, type: "kospi", category: "2차전지 제조" },
    { code: "207940", name: "삼성바이오로직스", basePrice: 785000, type: "kospi", category: "바이오 의약품" },
    { code: "005380", name: "현대차", basePrice: 268500, type: "kospi", category: "자동차 제조" },
    { code: "000270", name: "기아", basePrice: 121400, type: "kospi", category: "자동차 제조" },
    { code: "068270", name: "셀트리온", basePrice: 184300, type: "kospi", category: "바이오시밀러" },
    { code: "105560", name: "KB금융", basePrice: 78900, type: "kospi", category: "금융지주" },
    { code: "035420", name: "NAVER", basePrice: 182100, type: "kospi", category: "IT 서비스/포털" },
    { code: "035720", name: "카카오", basePrice: 46200, type: "kospi", category: "IT 서비스/플랫폼" },
    { code: "005490", name: "POSCO홀딩스", basePrice: 388500, type: "kospi", category: "철강 및 2차전지재료" },
    { code: "051910", name: "LG화학", basePrice: 395000, type: "kospi", category: "종합 화학/배터리" },
    { code: "247540", name: "에코프로비엠", basePrice: 193500, type: "kosdaq", category: "2차전지 양극재" },
    { code: "086520", name: "에코프로", basePrice: 95800, type: "kosdaq", category: "2차전지 지주사" },
    { code: "196170", name: "알테오젠", basePrice: 182500, type: "kosdaq", category: "바이오 의약" },
    { code: "028300", name: "HLB", basePrice: 68400, type: "kosdaq", category: "항암 신약 개발" },
    { code: "293490", name: "카카오게임즈", basePrice: 21300, type: "kosdaq", category: "모바일/PC 게임" },
    { code: "253450", name: "스튜디오드래곤", basePrice: 42100, type: "kosdaq", category: "콘텐츠/드라마" },
    { code: "035900", name: "JYP Ent.", basePrice: 61200, type: "kosdaq", category: "엔터테인먼트" },
    { code: "122870", name: "와이지엔터테인먼트", basePrice: 39800, type: "kosdaq", category: "엔터테인먼트" }
  ];

  // 2. Market State Variables
  let stocksList = STOCKS_DATABASE.map(stock => ({
    ...stock,
    currentPrice: stock.basePrice,
    prevPrice: stock.basePrice,
    dailyChangeRate: (Math.random() * 3 - 1.5), // Initial random change rate %
    history: generateHistoricalData(stock.basePrice, 30) // Generate 30 days history
  }));

  // Setup current price based on daily change rate
  stocksList.forEach(stock => {
    const changeFactor = 1 + (stock.dailyChangeRate / 100);
    stock.currentPrice = Math.round(stock.basePrice * changeFactor);
    stock.prevPrice = stock.currentPrice;
    // Update the last element in history with current price
    stock.history[stock.history.length - 1] = stock.currentPrice;
  });

  let marketIndices = {
    kospi: { val: 2624.50, prevVal: 2624.50, changeRate: 0.48, history: generateIndexHistory(2624.50, 30) },
    kosdaq: { val: 848.12, prevVal: 848.12, changeRate: -0.24, history: generateIndexHistory(848.12, 30) }
  };

  let portfolio = [];
  let activeStockCode = "005930"; // Default: Samsung Electronics
  let mainChart = null;
  let kospiSpark = null;
  let kosdaqSpark = null;
  let selectedStockForModal = null;
  let isSimulating = true;
  let simIntervalId = null;

  // 3. Korean Cho-sung Search Logic
  const CHO_SUNG_LIST = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  
  function getChoSungString(str) {
    let result = "";
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i) - 44032;
      if (code >= 0 && code <= 11172) {
        result += CHO_SUNG_LIST[Math.floor(code / 588)];
      } else {
        result += str.charAt(i);
      }
    }
    return result;
  }

  // 4. Historical Data Generators (Random Walk)
  function generateHistoricalData(basePrice, days) {
    let data = [];
    let current = basePrice;
    const now = new Date();
    
    for (let i = days; i > 0; i--) {
      // Small random walk backwards
      const pct = (Math.random() * 3 - 1.5) / 100;
      current = Math.round(current * (1 - pct));
      data.unshift(current);
    }
    return data;
  }

  function generateIndexHistory(baseVal, points) {
    let data = [];
    let current = baseVal;
    for (let i = points; i > 0; i--) {
      const pct = (Math.random() * 1.5 - 0.75) / 100;
      current = parseFloat((current * (1 - pct)).toFixed(2));
      data.unshift(current);
    }
    return data;
  }

  // Helper date labels for 30 days
  function getHistoricalLabels(days) {
    let labels = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
    }
    return labels;
  }

  // 5. Initial Execution & Page Building
  init();

  function init() {
    loadPortfolioFromStorage();
    updateDigitalClock();
    setInterval(updateDigitalClock, 1000);
    
    // Setup initial Index Charts
    renderIndexSparklines();
    
    // Populate components
    updateIndicesUI();
    renderYesterdaySummaryTable();
    renderSearchResults("");
    updatePortfolioTable();
    updatePortfolioSummary();
    renderMainChart();
    
    // Setup Event Listeners
    setupEventListeners();
    
    // Start Simulation Loop
    startSimulation();
  }

  // 6. UI Updates: Digital Clock
  function updateDigitalClock() {
    const timeEl = document.getElementById('live-time');
    if (!timeEl) return;
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    timeEl.textContent = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  // 7. LocalStorage Portfolio Load/Save
  function loadCustomStocksFromStorage() {
    const stored = localStorage.getItem('kstock_custom_stocks');
    if (stored) {
      try {
        const customStocks = JSON.parse(stored);
        customStocks.forEach(cs => {
          if (!stocksList.some(s => s.code === cs.code)) {
            if (!cs.history || cs.history.length === 0) {
              cs.history = generateHistoricalData(cs.currentPrice, 30);
            }
            stocksList.push(cs);
          }
        });
      } catch (e) {
        console.error("Failed to parse custom stocks from localStorage", e);
      }
    }
  }

  function saveCustomStocksToStorage() {
    const customStocks = stocksList.filter(s => !STOCKS_DATABASE.some(db => db.code === s.code));
    localStorage.setItem('kstock_custom_stocks', JSON.stringify(customStocks));
  }

  function loadPortfolioFromStorage() {
    loadCustomStocksFromStorage();
    
    const stored = localStorage.getItem('kstock_portfolio');
    if (stored) {
      try {
        portfolio = JSON.parse(stored);
        // 백업본 또는 저장 데이터 복원 시 stocksList에 없는 코드가 있을 경우 가상 종목 자동 예외 복구
        portfolio.forEach(item => {
          if (!stocksList.some(s => s.code === item.code)) {
            const tempStock = {
              code: item.code,
              name: `가상종목_${item.code}`,
              basePrice: item.buyPrice,
              currentPrice: item.buyPrice,
              prevPrice: item.buyPrice,
              dailyChangeRate: 0.0,
              type: "kospi",
              category: "복원된 종목",
              history: generateHistoricalData(item.buyPrice, 30)
            };
            stocksList.push(tempStock);
          }
        });
        saveCustomStocksToStorage();
      } catch (e) {
        console.error("Failed to parse portfolio from localStorage. Using defaults.", e);
        loadDefaultPortfolio();
      }
    } else {
      loadDefaultPortfolio();
    }
  }

  function loadDefaultPortfolio() {
    // Beautiful initial state defaults
    portfolio = [
      { code: "005930", buyPrice: 72500, quantity: 50 },  // 삼성전자
      { code: "035420", buyPrice: 198000, quantity: 10 }, // NAVER
      { code: "247540", buyPrice: 205000, quantity: 15 }  // 에코프로비엠
    ];
    savePortfolioToStorage();
  }

  function savePortfolioToStorage() {
    localStorage.setItem('kstock_portfolio', JSON.stringify(portfolio));
  }

  // 8. Event Listeners Setup
  function setupEventListeners() {
    // Stock search input keyup
    const searchInput = document.getElementById('stock-search-input');
    searchInput.addEventListener('keyup', (e) => {
      renderSearchResults(e.target.value.trim());
    });
    
    // Simulation Switch Toggle
    const simToggle = document.getElementById('simulation-toggle');
    simToggle.addEventListener('change', (e) => {
      isSimulating = e.target.checked;
      const statusText = document.getElementById('market-status-text');
      if (isSimulating) {
        startSimulation();
        statusText.textContent = "장외 시뮬레이션 활성";
        statusText.parentElement.querySelector('.status-dot').style.backgroundColor = '#10b981';
      } else {
        stopSimulation();
        statusText.textContent = "시뮬레이션 일시정지";
        statusText.parentElement.querySelector('.status-dot').style.backgroundColor = '#f59e0b';
      }
    });

    // Close Modal Button
    document.getElementById('modal-close-btn').addEventListener('click', hideAddStockModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', hideAddStockModal);
    
    // Modal Apply Current Price
    document.getElementById('btn-fill-current-price').addEventListener('click', () => {
      if (selectedStockForModal) {
        document.getElementById('input-buy-price').value = selectedStockForModal.currentPrice;
      }
    });
    
    // Add Stock Form Submit
    document.getElementById('add-stock-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const buyPrice = parseInt(document.getElementById('input-buy-price').value);
      const quantity = parseFloat(document.getElementById('input-quantity').value);
      
      if (selectedStockForModal && buyPrice > 0 && quantity > 0) {
        addStockToPortfolio(selectedStockForModal.code, buyPrice, quantity);
        hideAddStockModal();
      }
    });

    // Import/Export Portfolio Buttons
    document.getElementById('btn-export-portfolio').addEventListener('click', exportPortfolioJSON);
    document.getElementById('btn-import-portfolio').addEventListener('click', () => {
      document.getElementById('portfolio-file-input').click();
    });
    document.getElementById('portfolio-file-input').addEventListener('change', importPortfolioJSON);

    // Show Add by Ticker Code Modal
    document.getElementById('btn-add-by-code').addEventListener('click', showAddByCodeModal);
    
    // Close Add by Ticker Code Modal
    document.getElementById('modal-close-by-code-btn').addEventListener('click', hideAddByCodeModal);
    document.getElementById('modal-cancel-by-code-btn').addEventListener('click', hideAddByCodeModal);
    
    // Code lookup dynamic validation
    const codeInput = document.getElementById('input-add-code');
    if (codeInput) {
      codeInput.addEventListener('input', (e) => {
        const code = e.target.value.trim();
        const resultEl = document.getElementById('code-lookup-result');
        const customNameGroup = document.getElementById('custom-name-group');
        const customNameInput = document.getElementById('input-add-name');
        
        if (!resultEl) return;
        
        if (code.length === 6) {
          const matched = stocksList.find(s => s.code === code);
          resultEl.style.display = "flex";
          
          if (matched) {
            resultEl.innerHTML = `
              <div style="display: flex; align-items: center; gap: 6px; color: #10b981; font-weight: 600;">
                <i data-lucide="check-circle" style="width: 14px; height: 14px;"></i>
                <span>일치 종목 발견: ${matched.name}</span>
              </div>
              <span class="badge bg-up-light up" style="font-size: 10px;">${matched.type.toUpperCase()}</span>
            `;
            if (customNameGroup) customNameGroup.style.display = "none";
            if (customNameInput) {
              customNameInput.removeAttribute('required');
              customNameInput.value = "";
            }
            document.getElementById('input-add-buy-price').value = matched.currentPrice;
          } else {
            resultEl.innerHTML = `
              <div style="display: flex; align-items: center; gap: 6px; color: #f59e0b; font-weight: 600;">
                <i data-lucide="help-circle" style="width: 14px; height: 14px;"></i>
                <span>신규 종목 코드 (종목명을 입력하세요)</span>
              </div>
            `;
            if (customNameGroup) customNameGroup.style.display = "block";
            if (customNameInput) {
              customNameInput.setAttribute('required', 'true');
              customNameInput.value = "";
            }
            document.getElementById('input-add-buy-price').value = ""; // Let user fill real price
          }
          lucide.createIcons();
        } else {
          resultEl.style.display = "none";
          if (customNameGroup) customNameGroup.style.display = "none";
          if (customNameInput) {
            customNameInput.removeAttribute('required');
            customNameInput.value = "";
          }
        }
      });
    }
    
    // Submit Add by Ticker Code Form
    const addByCodeForm = document.getElementById('add-by-code-form');
    if (addByCodeForm) {
      addByCodeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('input-add-code').value.trim();
        const buyPrice = parseInt(document.getElementById('input-add-buy-price').value);
        const quantity = parseFloat(document.getElementById('input-add-quantity').value);
        
        if (code.length === 6 && buyPrice > 0 && quantity > 0) {
          let matched = stocksList.find(s => s.code === code);
          if (!matched) {
            const customNameInput = document.getElementById('input-add-name');
            const customName = customNameInput && customNameInput.value.trim() !== "" ? customNameInput.value.trim() : `임의종목_${code}`;
            
            // Register as custom stock in DB
            matched = {
              code: code,
              name: customName,
              basePrice: buyPrice,
              currentPrice: buyPrice,
              prevPrice: buyPrice,
              dailyChangeRate: 0.0,
              type: "kospi",
              category: "사용자 직접등록",
              history: generateHistoricalData(buyPrice, 30)
            };
            stocksList.push(matched);
            saveCustomStocksToStorage(); // 사용자 등록 종목 즉각 영구 저장
            
            // Sync search list
            renderSearchResults(document.getElementById('stock-search-input').value.trim());
          }
          
          addStockToPortfolio(code, buyPrice, quantity);
          hideAddByCodeModal();
        }
      });
    }
  }

  // 9. Stock Simulation Engine (Random Walk Generator)
  function startSimulation() {
    if (simIntervalId) clearInterval(simIntervalId);
    
    simIntervalId = setInterval(() => {
      if (!isSimulating) return;

      // Update individual stock prices
      stocksList.forEach(stock => {
        stock.prevPrice = stock.currentPrice;
        
        // Define random fluctuation percentage: -0.8% to +0.8%
        const volatility = 0.008;
        // Bias slightly upwards for a positive market feel
        const bias = 0.0003; 
        const changePct = (Math.random() - 0.5 + bias) * volatility;
        
        stock.currentPrice = Math.max(100, Math.round(stock.currentPrice * (1 + changePct)));
        stock.dailyChangeRate += (changePct * 100);
        
        // Clamp daily change rate between -30% and +30% (Standard Korean Limit)
        stock.dailyChangeRate = Math.max(-30, Math.min(30, stock.dailyChangeRate));
        
        // Push current price to stock history end
        stock.history[stock.history.length - 1] = stock.currentPrice;
      });

      // Update KOSPI & KOSDAQ indices based on component stocks
      let kospiWeight = 0;
      let kosdaqWeight = 0;
      
      stocksList.forEach(s => {
        const change = (s.currentPrice - s.prevPrice) / s.prevPrice;
        if (s.type === 'kospi') kospiWeight += change;
        else kosdaqWeight += change;
      });
      
      const kospiChange = (kospiWeight / 12) * 100;
      const kosdaqChange = (kosdaqWeight / 8) * 100;

      marketIndices.kospi.prevVal = marketIndices.kospi.val;
      marketIndices.kospi.val = parseFloat((marketIndices.kospi.val * (1 + kospiChange/100)).toFixed(2));
      marketIndices.kospi.changeRate += kospiChange;
      marketIndices.kospi.history[marketIndices.kospi.history.length - 1] = marketIndices.kospi.val;
      
      marketIndices.kosdaq.prevVal = marketIndices.kosdaq.val;
      marketIndices.kosdaq.val = parseFloat((marketIndices.kosdaq.val * (1 + kosdaqChange/100)).toFixed(2));
      marketIndices.kosdaq.changeRate += kosdaqChange;
      marketIndices.kosdaq.history[marketIndices.kosdaq.history.length - 1] = marketIndices.kosdaq.val;

      // Update Components
      updateIndicesUI();
      updatePortfolioTable();
      updatePortfolioSummary();
      updateActiveChartRealtime();
      
      // Re-render search in background without breaking cursor focus
      const searchInput = document.getElementById('stock-search-input');
      if (searchInput && document.activeElement !== searchInput) {
        renderSearchResults(searchInput.value.trim());
      } else {
        // Just update price readouts inside the list items safely
        updateSearchResultsPriceReadouts();
      }
    }, 2000);
  }

  function stopSimulation() {
    if (simIntervalId) {
      clearInterval(simIntervalId);
      simIntervalId = null;
    }
  }

  // 10. UI Update: Market Indices
  function updateIndicesUI() {
    const indices = ['kospi', 'kosdaq'];
    
    indices.forEach(idx => {
      const data = marketIndices[idx];
      const card = document.getElementById(`${idx}-card`);
      const valEl = document.getElementById(`${idx}-val`);
      const chgEl = document.getElementById(`${idx}-change`);
      const iconEl = document.getElementById(`${idx}-icon`);
      
      if (!card || !valEl || !chgEl) return;
      
      // Update values
      valEl.textContent = data.val.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      
      // Update percentage change
      const sign = data.changeRate >= 0 ? "+" : "";
      chgEl.textContent = `${sign}${data.changeRate.toFixed(2)}%`;
      
      // Color adjustment
      const isUp = data.changeRate >= 0;
      
      // Reset classes
      valEl.className = `index-value num-font ${isUp ? 'up' : 'down'}`;
      chgEl.className = `index-change ${isUp ? 'up' : 'down'}`;
      
      if (iconEl) {
        iconEl.className = isUp ? 'up' : 'down';
        iconEl.setAttribute('data-lucide', isUp ? 'chevron-up' : 'chevron-down');
        // Re-draw lucide icon
        lucide.createIcons();
      }
      
      // Tick flash animation
      if (data.val !== data.prevVal) {
        const flashClass = data.val > data.prevVal ? 'flash-up' : 'flash-down';
        card.classList.remove('flash-up', 'flash-down');
        // Trigger reflow
        void card.offsetWidth;
        card.classList.add(flashClass);
      }
      
      // Update sparklines
      if (idx === 'kospi' && kospiSpark) {
        kospiSpark.data.datasets[0].data = data.history;
        kospiSpark.data.datasets[0].borderColor = isUp ? '#f23645' : '#2962ff';
        kospiSpark.data.datasets[0].backgroundColor = isUp ? 'rgba(242, 54, 69, 0.04)' : 'rgba(41, 98, 255, 0.04)';
        kospiSpark.update('none');
      } else if (idx === 'kosdaq' && kosdaqSpark) {
        kosdaqSpark.data.datasets[0].data = data.history;
        kosdaqSpark.data.datasets[0].borderColor = isUp ? '#f23645' : '#2962ff';
        kosdaqSpark.data.datasets[0].backgroundColor = isUp ? 'rgba(242, 54, 69, 0.04)' : 'rgba(41, 98, 255, 0.04)';
        kosdaqSpark.update('none');
      }
    });
  }

  // 11. Render Sparkline Charts for Indices
  function renderIndexSparklines() {
    const sparklines = [
      { id: 'kospi-spark-chart', data: marketIndices.kospi.history, isUp: marketIndices.kospi.changeRate >= 0 },
      { id: 'kosdaq-spark-chart', data: marketIndices.kosdaq.history, isUp: marketIndices.kosdaq.changeRate >= 0 }
    ];
    
    sparklines.forEach(spark => {
      const ctx = document.getElementById(spark.id).getContext('2d');
      const config = {
        type: 'line',
        data: {
          labels: getHistoricalLabels(30),
          datasets: [{
            data: spark.data,
            borderColor: spark.isUp ? '#f23645' : '#2962ff',
            borderWidth: 1.5,
            pointRadius: 0,
            pointHitRadius: 0,
            fill: true,
            backgroundColor: spark.isUp ? 'rgba(242, 54, 69, 0.04)' : 'rgba(41, 98, 255, 0.04)',
            tension: 0.2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: { display: false },
            y: { display: false }
          }
        }
      };
      
      if (spark.id === 'kospi-spark-chart') {
        if (kospiSpark) kospiSpark.destroy();
        kospiSpark = new Chart(ctx, config);
      } else {
        if (kosdaqSpark) kosdaqSpark.destroy();
        kosdaqSpark = new Chart(ctx, config);
      }
    });
  }

  // 12. Search Stocks System
  function renderSearchResults(query) {
    const listEl = document.getElementById('search-results');
    if (!listEl) return;
    
    listEl.innerHTML = "";
    
    const cleanQuery = query.toLowerCase().replace(/\s/g, "");
    const queryCho = getChoSungString(cleanQuery);
    
    const filtered = stocksList.filter(stock => {
      if (cleanQuery === "") return false; // Don't show anything on empty search
      
      const cleanName = stock.name.toLowerCase();
      const stockCho = getChoSungString(cleanName);
      
      // Match by Name, Code, Ticker or Cho-sung (초성)
      return cleanName.includes(cleanQuery) || 
             stock.code.includes(cleanQuery) || 
             stockCho.includes(queryCho);
    });
    
    if (cleanQuery === "") {
      // Elegant default view showing 5 popular items
      const popularStocks = stocksList.slice(0, 5);
      popularStocks.forEach(stock => {
        listEl.appendChild(createSearchItemDOM(stock));
      });
      return;
    }
    
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="padding: 20px;">
          <p style="font-size: 13px;">일치하는 종목을 찾지 못했습니다.</p>
        </div>
      `;
      return;
    }
    
    filtered.forEach(stock => {
      listEl.appendChild(createSearchItemDOM(stock));
    });
  }

  function createSearchItemDOM(stock) {
    const div = document.createElement('div');
    div.className = 'search-item';
    div.setAttribute('data-stock-code', stock.code);
    
    const sign = stock.dailyChangeRate >= 0 ? "+" : "";
    const colorClass = stock.dailyChangeRate >= 0 ? 'up' : 'down';
    
    div.innerHTML = `
      <div class="stock-brief">
        <span class="stock-brief-name">${stock.name}</span>
        <span class="stock-brief-code">${stock.code} <span style="font-size:9px; opacity:0.8; padding:1px 3px; background:rgba(255,255,255,0.05); border-radius:3px;">${stock.type.toUpperCase()}</span></span>
      </div>
      <div class="stock-brief-price">
        <div class="stock-brief-current num-font">₩${stock.currentPrice.toLocaleString()}</div>
        <div class="stock-brief-change ${colorClass} num-font">${sign}${stock.dailyChangeRate.toFixed(2)}%</div>
      </div>
    `;
    
    // Add Click Listeners
    div.addEventListener('click', (e) => {
      // If clicking inside item, load in Chart or trigger Add Modal
      // Standard behavior: load in chart, double click or icon to add? Let's show detailed chart and let them add.
      // We can also double-click or offer an add button.
      // To keep it simple and elegant, single-click selects the stock (loads in chart).
      // Let's add a small quick-add button inside the search-item.
      const addBtn = document.createElement('button');
      addBtn.className = 'btn btn-primary';
      addBtn.style.padding = '4px 8px';
      addBtn.style.fontSize = '11px';
      addBtn.style.marginLeft = '12px';
      addBtn.innerHTML = '<i data-lucide="plus" style="width:12px; height:12px;"></i> 추가';
      
      // Wait, let's append it on hover or directly. Let's make it simpler: clicking search item loads it in chart.
      // And we can have a button to "보유 종목에 추가" directly from the detailed chart or search item!
      // Let's modify search item design slightly to contain a small hover button or just load modal on double click/long press.
      // Even simpler: clicking a search item loads it in the main chart. From the main chart, you can press a button to add it,
      // OR we can add a small plus button right in the search list!
    });
    
    // Let's add the quick add listener
    div.addEventListener('click', (e) => {
      // Check if they want to select it for the chart
      activeStockCode = stock.code;
      renderMainChart();
      updateChartHeaderUI(stock);
    });

    // Add a double-click event to open Add Stock Modal
    div.addEventListener('dblclick', () => {
      showAddStockModal(stock);
    });
    
    return div;
  }

  function updateSearchResultsPriceReadouts() {
    const items = document.querySelectorAll('.search-item');
    items.forEach(item => {
      const code = item.getAttribute('data-stock-code');
      const stock = stocksList.find(s => s.code === code);
      if (!stock) return;
      
      const priceEl = item.querySelector('.stock-brief-current');
      const changeEl = item.querySelector('.stock-brief-change');
      
      if (priceEl && changeEl) {
        priceEl.textContent = `₩${stock.currentPrice.toLocaleString()}`;
        const sign = stock.dailyChangeRate >= 0 ? "+" : "";
        changeEl.textContent = `${sign}${stock.dailyChangeRate.toFixed(2)}%`;
        
        const isUp = stock.dailyChangeRate >= 0;
        changeEl.className = `stock-brief-change ${isUp ? 'up' : 'down'}`;
      }
    });
  }

  // 13. Modal View Manager
  function showAddStockModal(stock) {
    selectedStockForModal = stock;
    document.getElementById('modal-stock-name').textContent = stock.name;
    document.getElementById('modal-stock-code').textContent = stock.code;
    document.getElementById('modal-stock-price').textContent = `₩${stock.currentPrice.toLocaleString()}`;
    
    // Reset form values
    document.getElementById('input-buy-price').value = stock.currentPrice;
    document.getElementById('input-quantity').value = 10;
    
    document.getElementById('add-stock-modal').classList.add('active');
  }

  function hideAddStockModal() {
    document.getElementById('add-stock-modal').classList.remove('active');
    selectedStockForModal = null;
  }

  // 14. Portfolio Asset Calculation & Rendering
  function addStockToPortfolio(code, buyPrice, quantity) {
    // Check if stock already exists in portfolio
    const existingIndex = portfolio.findIndex(item => item.code === code);
    
    if (existingIndex >= 0) {
      // Average down/up: recalculate weighted average buy price & quantity
      const existing = portfolio[existingIndex];
      const totalCost = (existing.buyPrice * existing.quantity) + (buyPrice * quantity);
      const totalQty = existing.quantity + quantity;
      
      existing.buyPrice = Math.round(totalCost / totalQty);
      existing.quantity = totalQty;
    } else {
      portfolio.push({ code, buyPrice, quantity });
    }
    
    savePortfolioToStorage();
    updatePortfolioTable();
    updatePortfolioSummary();
  }

  function deleteStockFromPortfolio(code) {
    portfolio = portfolio.filter(item => item.code !== code);
    savePortfolioToStorage();
    updatePortfolioTable();
    updatePortfolioSummary();
  }

  function updatePortfolioTable() {
    const listEl = document.getElementById('portfolio-list');
    if (!listEl) return;
    
    listEl.innerHTML = "";
    
    if (portfolio.length === 0) {
      listEl.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <span class="empty-state-icon">💼</span>
              <p>아직 등록된 보유 종목이 없습니다.</p>
              <span style="font-size:12px; opacity:0.7;">좌측 검색창에서 종목을 검색한 후 더블클릭하여 보유 수량과 평단가를 등록해보세요!</span>
            </div>
          </td>
        </tr>
      `;
      return;
    }
    
    portfolio.forEach(item => {
      const stock = stocksList.find(s => s.code === item.code);
      if (!stock) return;
      
      const totalBuyPrice = item.buyPrice * item.quantity;
      const totalCurrentPrice = stock.currentPrice * item.quantity;
      const evaluationProfit = totalCurrentPrice - totalBuyPrice;
      const roi = (evaluationProfit / totalBuyPrice) * 100;
      
      const tr = document.createElement('tr');
      tr.setAttribute('data-tr-code', item.code);
      
      const sign = evaluationProfit >= 0 ? "+" : "";
      const colorClass = evaluationProfit >= 0 ? 'up' : 'down';
      
      tr.innerHTML = `
        <td>
          <div class="portfolio-stock-name" data-code="${item.code}">
            ${stock.name} <span class="ticker-code">${item.code}</span>
          </div>
        </td>
        <td style="text-align: right;" class="num-font">₩${item.buyPrice.toLocaleString()}</td>
        <td style="text-align: right;" class="num-font">${item.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })} 주</td>
        <td style="text-align: right;" class="num-font">₩${totalBuyPrice.toLocaleString()}</td>
        <td style="text-align: right;" class="num-font ${stock.currentPrice > stock.prevPrice ? 'up' : stock.currentPrice < stock.prevPrice ? 'down' : ''}">₩${stock.currentPrice.toLocaleString()}</td>
        <td style="text-align: right;" class="num-font">₩${totalCurrentPrice.toLocaleString()}</td>
        <td style="text-align: right;" class="num-font ${colorClass}">
          ${sign}${evaluationProfit.toLocaleString()}원<br>
          <span style="font-size:11px; font-weight:700;">(${sign}${roi.toFixed(2)}%)</span>
        </td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-delete-stock" style="padding: 4px 8px; font-size:11px;" data-code="${item.code}">삭제</button>
        </td>
      `;
      
      // Flash table row cell if current price changed
      if (stock.currentPrice !== stock.prevPrice) {
        const targetTd = tr.children[4]; // Current price column index
        const flashClass = stock.currentPrice > stock.prevPrice ? 'flash-up' : 'flash-down';
        targetTd.classList.remove('flash-up', 'flash-down');
        void targetTd.offsetWidth; // Reflow
        targetTd.classList.add(flashClass);
      }
      
      // Row clicks loads chart
      tr.querySelector('.portfolio-stock-name').addEventListener('click', () => {
        activeStockCode = item.code;
        renderMainChart();
        updateChartHeaderUI(stock);
      });
      
      // Delete button listener
      tr.querySelector('.btn-delete-stock').addEventListener('click', (e) => {
        e.stopPropagation(); // Avoid loading chart
        if (confirm(`${stock.name} 종목을 포트폴리오에서 삭제하시겠습니까?`)) {
          deleteStockFromPortfolio(item.code);
        }
      });
      
      listEl.appendChild(tr);
    });
  }

  function updatePortfolioSummary() {
    let totalBuy = 0;
    let totalCurrent = 0;
    
    portfolio.forEach(item => {
      const stock = stocksList.find(s => s.code === item.code);
      if (!stock) return;
      
      totalBuy += (item.buyPrice * item.quantity);
      totalCurrent += (stock.currentPrice * item.quantity);
    });
    
    const profit = totalCurrent - totalBuy;
    const roi = totalBuy > 0 ? (profit / totalBuy) * 100 : 0.00;
    
    // DOM injection
    const totalValEl = document.getElementById('total-val');
    const totalBuyValEl = document.getElementById('total-buy-val');
    const totalProfitValEl = document.getElementById('total-profit-val');
    const totalRoiBadgeEl = document.getElementById('total-roi-badge');
    
    totalValEl.textContent = `₩${totalCurrent.toLocaleString()}`;
    totalBuyValEl.textContent = `₩${totalBuy.toLocaleString()}`;
    
    const sign = profit >= 0 ? "+" : "";
    totalProfitValEl.textContent = `${sign}₩${profit.toLocaleString()}`;
    
    // Reset color classes
    const isUp = profit >= 0;
    totalProfitValEl.className = `summary-value num-font ${profit === 0 ? 'flat' : isUp ? 'up' : 'down'}`;
    
    totalRoiBadgeEl.textContent = `${sign}${roi.toFixed(2)}%`;
    totalRoiBadgeEl.className = `badge num-font ${profit === 0 ? 'flat' : isUp ? 'bg-up-light up' : 'bg-down-light down'}`;
  }

  // 15. Main Technical Chart.js Renderer
  function renderMainChart() {
    const canvas = document.getElementById('main-stock-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const activeStock = stocksList.find(s => s.code === activeStockCode);
    if (!activeStock) return;
    
    // Generate dates
    const labels = getHistoricalLabels(30);
    const dataPoints = activeStock.history;
    
    // Check if chart requires positive (red) or negative (blue) coloration
    const baseValue = dataPoints[0];
    const currentValue = dataPoints[dataPoints.length - 1];
    const isUp = currentValue >= baseValue;
    
    const color = isUp ? '#f23645' : '#2962ff';
    const gradient = ctx.createLinearGradient(0, 0, 0, 350);
    gradient.addColorStop(0, isUp ? 'rgba(242, 54, 69, 0.22)' : 'rgba(41, 98, 255, 0.22)');
    gradient.addColorStop(1, 'rgba(12, 15, 22, 0)');
    
    // Destroy previous Chart instance to release canvas memory safely
    if (mainChart) {
      mainChart.destroy();
    }
    
    const config = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: `${activeStock.name} 주가 추이`,
          data: dataPoints,
          borderColor: color,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 6,
          pointBackgroundColor: color,
          pointBorderColor: '#0c0f16',
          pointBorderWidth: 1.5,
          fill: true,
          backgroundColor: gradient,
          tension: 0.15
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1e222d',
            titleColor: '#9095a6',
            bodyColor: '#f2f5f8',
            borderColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                return ` 종가: ₩${context.parsed.y.toLocaleString()}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { color: '#9095a6', font: { size: 11, family: 'Inter' } }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: {
              color: '#9095a6',
              font: { size: 11, family: 'Outfit' },
              callback: function(value) {
                return `₩${value.toLocaleString()}`;
              }
            }
          }
        }
      }
    };
    
    mainChart = new Chart(ctx, config);
    updateChartHeaderUI(activeStock);
  }

  function updateChartHeaderUI(stock) {
    const nameEl = document.getElementById('chart-stock-name');
    const codeEl = document.getElementById('chart-stock-code');
    const badgeEl = document.getElementById('chart-stock-badge');
    const priceEl = document.getElementById('chart-stock-price');
    const changeEl = document.getElementById('chart-stock-change');
    
    if (!nameEl || !codeEl || !priceEl || !changeEl) return;
    
    nameEl.textContent = stock.name;
    codeEl.textContent = stock.code;
    badgeEl.textContent = stock.category;
    badgeEl.className = `badge ${stock.type === 'kospi' ? 'bg-up-light up' : 'bg-down-light down'}`;
    
    priceEl.textContent = `₩${stock.currentPrice.toLocaleString()}`;
    
    const sign = stock.dailyChangeRate >= 0 ? "+" : "";
    changeEl.textContent = `${sign}${stock.dailyChangeRate.toFixed(2)}%`;
    
    const isUp = stock.dailyChangeRate >= 0;
    priceEl.className = `chart-stock-price num-font ${isUp ? 'up' : 'down'}`;
    changeEl.className = `chart-stock-change num-font ${isUp ? 'up' : 'down'}`;
  }

  function updateActiveChartRealtime() {
    if (!mainChart) return;
    
    const activeStock = stocksList.find(s => s.code === activeStockCode);
    if (!activeStock) return;
    
    // Update the last data point in Chart
    const dataPoints = activeStock.history;
    const lastIndex = dataPoints.length - 1;
    
    mainChart.data.datasets[0].data[lastIndex] = activeStock.currentPrice;
    
    // Update line color dynamically if overall status changed
    const baseValue = dataPoints[0];
    const currentValue = dataPoints[lastIndex];
    const isUp = currentValue >= baseValue;
    const color = isUp ? '#f23645' : '#2962ff';
    
    mainChart.data.datasets[0].borderColor = color;
    mainChart.data.datasets[0].pointBackgroundColor = color;
    
    mainChart.update('none'); // Update without animation for raw performance
    
    // Update Header readouts
    updateChartHeaderUI(activeStock);
  }

  // 16. Portfolio JSON Import/Export Services
  function exportPortfolioJSON() {
    if (portfolio.length === 0) {
      alert("내보낼 포트폴리오 데이터가 비어 있습니다.");
      return;
    }
    
    const dataStr = JSON.stringify(portfolio, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `kstock-portfolio-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(url);
  }

  function importPortfolioJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const imported = JSON.parse(e.target.result);
        
        if (Array.isArray(imported)) {
          // Standard validation on items
          const valid = imported.every(item => item.hasOwnProperty('code') && item.hasOwnProperty('buyPrice') && item.hasOwnProperty('quantity'));
          
          if (valid) {
            portfolio = imported;
            
            // 백업을 불러올 때도 stocksList에 없는 종목이 유입되면 자동으로 가상 종목 생성 및 병합 처리
            portfolio.forEach(item => {
              if (!stocksList.some(s => s.code === item.code)) {
                const tempStock = {
                  code: item.code,
                  name: `가상종목_${item.code}`,
                  basePrice: item.buyPrice,
                  currentPrice: item.buyPrice,
                  prevPrice: item.buyPrice,
                  dailyChangeRate: 0.0,
                  type: "kospi",
                  category: "복원된 종목",
                  history: generateHistoricalData(item.buyPrice, 30)
                };
                stocksList.push(tempStock);
              }
            });
            
            saveCustomStocksToStorage(); // 커스텀 종목 저장
            savePortfolioToStorage();    // 포트폴리오 데이터 저장
            
            updatePortfolioTable();
            updatePortfolioSummary();
            alert("포트폴리오 파일이 성공적으로 복원되었습니다!");
          } else {
            alert("불러오기 실패: 올바르지 않은 백업 파일 양식입니다.");
          }
        } else {
          alert("불러오기 실패: 파일 데이터가 배열 형식이 아닙니다.");
        }
      } catch (err) {
        console.error("Failed to read JSON portfolio file", err);
        alert("불러오기 실패: JSON 파일 형식이 올바르지 않습니다.");
      }
    };
    reader.readAsText(file);
    
    // Reset file input value
    event.target.value = "";
  }

  // [NEW] Modal Code Add View Manager
  function showAddByCodeModal() {
    document.getElementById('input-add-code').value = "";
    document.getElementById('input-add-buy-price').value = "";
    document.getElementById('input-add-quantity').value = 10;
    document.getElementById('code-lookup-result').style.display = "none";
    document.getElementById('add-by-code-modal').classList.add('active');
  }

  function hideAddByCodeModal() {
    document.getElementById('add-by-code-modal').classList.remove('active');
  }

  // [NEW] 어제 기준 시황 요약 데이터
  const YESTERDAY_DATA = [
    { name: "KOSPI", code: "지수", close: 2624.50, change: 12.50, rate: 0.48, volume: "4.1억 주", value: "9.8조 원", desc: "반도체 기관 순매수 유입 강세 마감" },
    { name: "KOSDAQ", code: "지수", close: 848.12, change: -2.04, rate: -0.24, volume: "9.8억 주", value: "6.2조 원", desc: "외인/기관 동반 매도세 소폭 조정" },
    { name: "삼성전자", code: "005930", close: 74500, change: 600, rate: 0.81, volume: "1,420만 주", value: "1.05조 원", desc: "HBM3E 납품 기대감 유입 상승" },
    { name: "SK하이닉스", code: "000660", close: 191200, change: 4200, rate: 2.25, volume: "310만 주", value: "5,900억 원", desc: "AI 메모리 수요 증가 및 신고가 갱신" },
    { name: "NAVER", code: "035420", close: 182100, change: -1500, rate: -0.82, volume: "85만 주", value: "1,550억 원", desc: "외국인 차익 매물 出 하향 조정" },
    { name: "카카오", code: "035720", close: 46200, change: -450, rate: -0.96, volume: "180만 주", value: "830억 원", desc: "규제 불확실성 지속에 따른 매물 출회" }
  ];

  // [NEW] 어제 기준 시황 요약 테이블 렌더링
  function renderYesterdaySummaryTable() {
    const listEl = document.getElementById('yesterday-summary-list');
    if (!listEl) return;
    
    listEl.innerHTML = "";
    
    YESTERDAY_DATA.forEach(item => {
      const tr = document.createElement('tr');
      const isUp = item.rate >= 0;
      const sign = item.change > 0 ? "+" : "";
      const colorClass = item.change > 0 ? "up" : item.change < 0 ? "down" : "flat";
      
      const changeText = item.change === 0 ? "0" : `${sign}${item.change.toLocaleString()}`;
      const rateText = item.rate === 0 ? "0.00%" : `${sign}${item.rate.toFixed(2)}%`;
      
      tr.innerHTML = `
        <td style="font-weight: 600;">
          ${item.name} 
          ${item.code !== "지수" ? `<span class="ticker-code">${item.code}</span>` : `<span class="ticker-code" style="background: rgba(41, 98, 255, 0.1); color: #a5b4fc;">지수</span>`}
        </td>
        <td style="text-align: right;" class="num-font">₩${item.close.toLocaleString(undefined, { minimumFractionDigits: item.code === "지수" ? 2 : 0 })}</td>
        <td style="text-align: right;" class="num-font ${colorClass}">${changeText}</td>
        <td style="text-align: right;" class="num-font ${colorClass}">${rateText}</td>
        <td style="text-align: right;" class="num-font">${item.volume}</td>
        <td style="text-align: right;" class="num-font">${item.value}</td>
        <td style="font-size: 12px; color: var(--text-secondary);">${item.desc}</td>
      `;
      listEl.appendChild(tr);
    });
  }

});
