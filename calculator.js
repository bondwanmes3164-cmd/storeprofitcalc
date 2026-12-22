(function () {
  const PLATFORMS = {
    shopify: {
      id: "shopify",
      label: "Shopify",
      defaults: {
        sellingPrice: 39,
        productCost: 12,
        shippingCost: 4.5,
        adCost: 10,
        returnRate: 4,
        otherCost: 0,
        shopifyFeePercent: 2.9,
        shopifyFixedFee: 0.3
      }
    },
    tiktok: {
      id: "tiktok",
      label: "TikTok Shop",
      defaults: {
        sellingPrice: 39,
        productCost: 12,
        shippingCost: 4.5,
        adCost: 10,
        returnRate: 4,
        otherCost: 0,
        tiktokReferralPercent: 6,
        tiktokAffiliatePercent: 0,
        tiktokFixedFee: 0
      }
    },
    amazon: {
      id: "amazon",
      label: "Amazon FBA",
      defaults: {
        sellingPrice: 39,
        productCost: 12,
        shippingCost: 1.5,
        adCost: 10,
        returnRate: 4,
        otherCost: 0,
        amazonReferralPercent: 15,
        amazonFbaFee: 3.96
      }
    },
    etsy: {
      id: "etsy",
      label: "Etsy",
      defaults: {
        sellingPrice: 39,
        productCost: 12,
        shippingCost: 4.5,
        adCost: 10,
        returnRate: 4,
        otherCost: 0,
        etsyTransactionPercent: 6.5,
        etsyPaymentPercent: 3,
        etsyPaymentFixed: 0.25,
        etsyListingFee: 0.2,
        etsyOffsitePercent: 0
      }
    }
  };

  const SHARED_FIELDS = [
    "sellingPrice",
    "productCost",
    "shippingCost",
    "adCost",
    "returnRate",
    "otherCost"
  ];

  const CURRENCIES = {
    USD: { symbol: "$", decimals: 2 },
    EUR: { symbol: "€", decimals: 2 },
    GBP: { symbol: "£", decimals: 2 },
    JPY: { symbol: "¥", decimals: 0 },
    CAD: { symbol: "C$", decimals: 2 },
    AUD: { symbol: "A$", decimals: 2 }
  };

  const state = {
    platform: "shopify",
    currency: "USD"
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function num(id) {
    const value = parseFloat($(id).value);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }

  function t(key) {
    return window.SPC_I18N ? window.SPC_I18N.t(key) : key;
  }

  function currencyMeta() {
    return CURRENCIES[state.currency] || CURRENCIES.USD;
  }

  function money(value) {
    const meta = currencyMeta();
    const sign = value < 0 ? "-" : "";
    const amount = meta.decimals === 0 ? Math.round(Math.abs(value)) : Math.abs(value);
    return sign + meta.symbol + amount.toFixed(meta.decimals);
  }

  function readCurrency() {
    try {
      const saved = localStorage.getItem("spc-currency");
      if (saved && CURRENCIES[saved]) return saved;
    } catch (error) {}
    return "USD";
  }

  function applyCurrencyChrome() {
    const symbol = currencyMeta().symbol;
    document.querySelectorAll("[data-currency-symbol]").forEach(function (node) {
      node.textContent = symbol;
    });
    const select = $("currencySelect");
    if (select) select.value = state.currency;
  }

  function setCurrency(code) {
    if (!CURRENCIES[code]) return;
    state.currency = code;
    try {
      localStorage.setItem("spc-currency", code);
    } catch (error) {}
    applyCurrencyChrome();
    render();
  }

  function pct(value) {
    return value.toFixed(2) + "%";
  }

  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  function platformFees(platform, price) {
    if (platform === "shopify") {
      return price * (num("shopifyFeePercent") / 100) + num("shopifyFixedFee");
    }
    if (platform === "tiktok") {
      return (
        price * (num("tiktokReferralPercent") / 100) +
        price * (num("tiktokAffiliatePercent") / 100) +
        num("tiktokFixedFee")
      );
    }
    if (platform === "amazon") {
      const referral = price * (num("amazonReferralPercent") / 100);
      return Math.max(referral, price > 0 ? 0.3 : 0) + num("amazonFbaFee");
    }
    let offsite = price * (num("etsyOffsitePercent") / 100);
    if (state.currency === "USD" && offsite > 100) offsite = 100;
    return (
      price * (num("etsyTransactionPercent") / 100) +
      price * (num("etsyPaymentPercent") / 100) +
      offsite +
      num("etsyPaymentFixed") +
      num("etsyListingFee")
    );
  }

  function percentFeeRate() {
    if (state.platform === "shopify") return num("shopifyFeePercent") / 100;
    if (state.platform === "tiktok") {
      return (num("tiktokReferralPercent") + num("tiktokAffiliatePercent")) / 100;
    }
    if (state.platform === "amazon") return num("amazonReferralPercent") / 100;
    return (
      num("etsyTransactionPercent") +
      num("etsyPaymentPercent") +
      num("etsyOffsitePercent")
    ) / 100;
  }

  function fixedOrderCost() {
    const base = num("productCost") + num("shippingCost") + num("adCost") + num("otherCost");
    if (state.platform === "shopify") return base + num("shopifyFixedFee");
    if (state.platform === "tiktok") return base + num("tiktokFixedFee");
    if (state.platform === "amazon") return base + num("amazonFbaFee");
    return base + num("etsyPaymentFixed") + num("etsyListingFee");
  }

  function reversePrice(targetMarginPercent) {
    const margin = Math.max(0, targetMarginPercent) / 100;
    let percent = percentFeeRate();
    let fixed = fixedOrderCost();
    let denom = 1 - margin - percent;
    if (denom <= 0) return null;
    let price = fixed / denom;

    if (state.platform === "amazon" && price > 0 && price * percent < 0.3) {
      const minDenom = 1 - margin;
      if (minDenom <= 0) return null;
      price = (fixed + 0.3) / minDenom;
    }

    if (state.platform === "etsy" && state.currency === "USD") {
      const offsiteRate = num("etsyOffsitePercent") / 100;
      if (offsiteRate > 0 && price * offsiteRate > 100) {
        percent -= offsiteRate;
        fixed += 100;
        denom = 1 - margin - percent;
        if (denom <= 0) return null;
        price = fixed / denom;
      }
    }
    return price;
  }

  function calculate() {
    const price = num("sellingPrice");
    const cogs = num("productCost");
    const shipping = num("shippingCost");
    const ads = num("adCost");
    const other = num("otherCost");
    const returnRate = Math.min(num("returnRate"), 100) / 100;
    const fees = platformFees(state.platform, price);

    const grossProfit = price - cogs - shipping - fees - other;
    const netProfit = grossProfit - ads;
    const margin = price > 0 ? (netProfit / price) * 100 : 0;
    const returnLoss = price * returnRate;
    const effectiveProfit = netProfit - returnLoss;
    const totalCost = cogs + shipping + fees + ads + other + returnLoss;
    const roi = totalCost > 0 ? (effectiveProfit / totalCost) * 100 : 0;
    const breakEvenRoas = grossProfit > 0 ? price / grossProfit : null;
    const effectiveMargin = price > 0 ? (effectiveProfit / price) * 100 : 0;

    return {
      price,
      cogs,
      shipping,
      ads,
      other,
      fees,
      returnRate,
      returnLoss,
      grossProfit,
      netProfit,
      margin,
      roi,
      breakEvenRoas,
      effectiveProfit,
      effectiveMargin,
      totalCost
    };
  }

  function health(result) {
    if (result.effectiveProfit <= 0 || result.price <= 0) {
      return { key: "loss", label: t("health.loss") };
    }
    if (result.effectiveMargin < 20) {
      return { key: "thin", label: t("health.thin") };
    }
    return { key: "healthy", label: t("health.healthy") };
  }

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value;
  }

  function renderBar(result) {
    const profitSlice = Math.max(result.effectiveProfit, 0);
    const parts = [
      { key: "cogs", value: result.cogs, color: "var(--cogs)" },
      { key: "shipping", value: result.shipping, color: "var(--shipping)" },
      { key: "fees", value: result.fees, color: "var(--fees)" },
      { key: "ads", value: result.ads, color: "var(--ads)" },
      { key: "returns", value: result.returnLoss, color: "var(--returns)" },
      { key: "other", value: result.other, color: "var(--other)" },
      { key: "profit", value: profitSlice, color: "var(--profit)" }
    ];
    const total = parts.reduce(function (sum, part) {
      return sum + part.value;
    }, 0);
    const bar = $("costBar");
    bar.innerHTML = "";
    parts.forEach(function (part) {
      if (part.value <= 0 || total <= 0) return;
      const span = document.createElement("span");
      span.style.width = (part.value / total) * 100 + "%";
      span.style.background = part.color;
      span.title = part.key;
      bar.appendChild(span);
    });

    setText("legendCogs", money(result.cogs));
    setText("legendShipping", money(result.shipping));
    setText("legendFees", money(result.fees));
    setText("legendAds", money(result.ads));
    setText("legendReturns", money(result.returnLoss));
    setText("legendProfit", money(result.effectiveProfit));
    const otherRow = $("legendOtherRow");
    if (otherRow) {
      otherRow.hidden = result.other <= 0;
      setText("legendOther", money(result.other));
    }
  }

  function render() {
    const result = calculate();
    const status = health(result);
    const badge = $("healthBadge");
    badge.className = "badge badge-" + status.key;
    badge.textContent = status.label;

    const netNode = $("netProfitValue");
    netNode.textContent = money(result.netProfit);
    netNode.classList.toggle("is-profit", result.netProfit > 0);
    netNode.classList.toggle("is-loss", result.netProfit <= 0);

    setText("grossProfitValue", money(result.grossProfit));
    setText("marginValue", pct(result.margin));
    setText("roiValue", pct(result.roi));
    setText(
      "roasValue",
      result.breakEvenRoas === null ? "N/A" : result.breakEvenRoas.toFixed(2) + "x"
    );
    setText("effectiveProfitValue", money(result.effectiveProfit));
    setText("feesValue", money(result.fees));
    setText(
      "roasHint",
      result.breakEvenRoas === null ? t("kpi.roasHintNa") : t("kpi.roasHint")
    );

    renderBar(result);
    renderReversePrice();
    window.__spcLastResult = result;
    window.__spcReversePrice = {
      suggested: reversePrice(num("targetMargin")),
      breakEven: reversePrice(0)
    };
    return result;
  }

  function renderReversePrice() {
    const suggestedNode = $("suggestedPriceValue");
    const breakEvenNode = $("breakEvenPriceValue");
    const message = $("reversePriceMessage");
    if (!suggestedNode || !breakEvenNode) return;
    const suggested = reversePrice(num("targetMargin"));
    const breakEven = reversePrice(0);
    if (suggested === null || breakEven === null) {
      suggestedNode.textContent = "—";
      breakEvenNode.textContent = breakEven === null ? "—" : money(breakEven);
      if (message) {
        message.hidden = false;
        message.textContent = t("reverse.invalid");
      }
      return;
    }
    suggestedNode.textContent = money(suggested);
    breakEvenNode.textContent = money(breakEven);
    if (message) message.hidden = true;
  }

  function applyDefaults(platform, preserveShared) {
    const defaults = PLATFORMS[platform].defaults;
    Object.keys(defaults).forEach(function (id) {
      if (preserveShared && SHARED_FIELDS.indexOf(id) !== -1) return;
      const input = $(id);
      if (input) input.value = defaults[id];
    });
  }

  function setPlatform(platform, options) {
    const preserveShared = options && options.preserveShared;
    state.platform = platform;
    document.querySelectorAll("[data-platform-tab]").forEach(function (tab) {
      const selected = tab.getAttribute("data-platform-tab") === platform;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll("[data-fee-fields]").forEach(function (block) {
      block.classList.toggle("is-active", block.getAttribute("data-fee-fields") === platform);
    });
    const label = $("platformFeeLabel");
    if (label) label.textContent = PLATFORMS[platform].label + " " + t("fee.suffix");
    applyDefaults(platform, preserveShared);
    render();
  }

  function summaryText(result) {
    const platform = PLATFORMS[state.platform].label;
    const roas =
      result.breakEvenRoas === null ? "N/A" : result.breakEvenRoas.toFixed(2) + "x";
    return [
      "StoreProfitCalc summary — " + platform + " (" + state.currency + ")",
      t("label.sellingPrice") + ": " + money(result.price),
      t("label.productCost") + ": " + money(result.cogs),
      t("label.shippingCost") + ": " + money(result.shipping),
      t("legend.fees") + ": " + money(result.fees),
      t("label.adCost") + ": " + money(result.ads),
      t("label.otherCost") + ": " + money(result.other),
      t("label.returnRate") + ": " + pct(result.returnRate * 100),
      t("kpi.gross") + ": " + money(result.grossProfit),
      t("kpi.netProfit") + ": " + money(result.netProfit),
      t("kpi.margin") + ": " + pct(result.margin),
      t("kpi.roi") + ": " + pct(result.roi),
      t("kpi.roas") + ": " + roas,
      t("legend.returns") + ": " + money(result.returnLoss),
      t("kpi.effective") + ": " + money(result.effectiveProfit)
    ].join("\n");
  }

  async function copySummary() {
    const result = calculate();
    const text = summaryText(result);
    const button = $("copySummaryBtn");
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      button.textContent = t("btn.copied");
      button.classList.add("btn-copied");
      window.setTimeout(function () {
        button.textContent = t("btn.copy");
        button.classList.remove("btn-copied");
      }, 1600);
    } catch (error) {
      button.textContent = t("btn.copyFailed");
      window.setTimeout(function () {
        button.textContent = t("btn.copy");
      }, 1600);
    }
  }

  function bind() {
    document.querySelectorAll("input[type='number']").forEach(function (input) {
      input.addEventListener("input", render);
    });

    const offsiteSelect = $("etsyOffsitePercent");
    if (offsiteSelect) offsiteSelect.addEventListener("change", render);

    document.querySelectorAll("[data-platform-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        setPlatform(tab.getAttribute("data-platform-tab"), { preserveShared: true });
      });
    });

    $("resetBtn").addEventListener("click", function () {
      const target = $("targetMargin");
      if (target) target.value = 25;
      setPlatform(state.platform, { preserveShared: false });
    });

    $("copySummaryBtn").addEventListener("click", copySummary);

    const currencySelect = $("currencySelect");
    if (currencySelect) {
      currencySelect.addEventListener("change", function () {
        setCurrency(currencySelect.value);
      });
    }

    window.addEventListener("spc:langchange", function () {
      const copyBtn = $("copySummaryBtn");
      if (copyBtn && !copyBtn.classList.contains("btn-copied")) {
        copyBtn.textContent = t("btn.copy");
      }
      const label = $("platformFeeLabel");
      if (label) label.textContent = PLATFORMS[state.platform].label + " " + t("fee.suffix");
      render();
    });
  }

  function init() {
    if (!$("sellingPrice")) return;
    state.currency = readCurrency();
    bind();
    applyCurrencyChrome();
    setPlatform("shopify", { preserveShared: false });
  }

  window.StoreProfitCalc = {
    calculate: calculate,
    reversePrice: reversePrice,
    setPlatform: setPlatform,
    setCurrency: setCurrency,
    money: money,
    platforms: PLATFORMS,
    currencies: CURRENCIES
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
