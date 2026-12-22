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
        etsyListingFee: 0.2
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

  const state = {
    platform: "shopify"
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function num(id) {
    const value = parseFloat($(id).value);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }

  function money(value) {
    const sign = value < 0 ? "-" : "";
    return sign + "$" + Math.abs(value).toFixed(2);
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
    return (
      price * (num("etsyTransactionPercent") / 100) +
      price * (num("etsyPaymentPercent") / 100) +
      num("etsyPaymentFixed") +
      num("etsyListingFee")
    );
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
      return { key: "loss", label: "Loss" };
    }
    if (result.effectiveMargin < 20) {
      return { key: "thin", label: "Thin" };
    }
    return { key: "healthy", label: "Healthy" };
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
      result.breakEvenRoas === null
        ? "Gross profit before ads is $0 or negative, so paid ads cannot break even."
        : "Selling price ÷ gross profit before ads."
    );

    renderBar(result);
    window.__spcLastResult = result;
    return result;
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
    if (label) label.textContent = PLATFORMS[platform].label + " fees";
    applyDefaults(platform, preserveShared);
    render();
  }

  function summaryText(result) {
    const platform = PLATFORMS[state.platform].label;
    const roas =
      result.breakEvenRoas === null ? "N/A" : result.breakEvenRoas.toFixed(2) + "x";
    return [
      "StoreProfitCalc summary — " + platform,
      "Selling price: " + money(result.price),
      "Product / COGS: " + money(result.cogs),
      "Shipping: " + money(result.shipping),
      "Platform / payment fees: " + money(result.fees),
      "Ad cost / CPA: " + money(result.ads),
      "Other cost: " + money(result.other),
      "Return rate: " + pct(result.returnRate * 100),
      "Gross profit: " + money(result.grossProfit),
      "Net profit per order: " + money(result.netProfit),
      "Profit margin: " + pct(result.margin),
      "ROI: " + pct(result.roi),
      "Break-even ROAS: " + roas,
      "Return loss: " + money(result.returnLoss),
      "Effective profit after returns: " + money(result.effectiveProfit)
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
      button.textContent = "Copied";
      button.classList.add("btn-copied");
      window.setTimeout(function () {
        button.textContent = "Copy Summary";
        button.classList.remove("btn-copied");
      }, 1600);
    } catch (error) {
      button.textContent = "Copy failed";
      window.setTimeout(function () {
        button.textContent = "Copy Summary";
      }, 1600);
    }
  }

  function bind() {
    document.querySelectorAll("input[type='number']").forEach(function (input) {
      input.addEventListener("input", render);
    });

    document.querySelectorAll("[data-platform-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        setPlatform(tab.getAttribute("data-platform-tab"), { preserveShared: true });
      });
    });

    $("resetBtn").addEventListener("click", function () {
      setPlatform(state.platform, { preserveShared: false });
    });

    $("copySummaryBtn").addEventListener("click", copySummary);
  }

  function init() {
    if (!$("sellingPrice")) return;
    bind();
    setPlatform("shopify", { preserveShared: false });
  }

  window.StoreProfitCalc = {
    calculate: calculate,
    setPlatform: setPlatform,
    platforms: PLATFORMS
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
