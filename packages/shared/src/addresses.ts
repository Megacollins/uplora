/**
 * Verified QIE mainnet contract addresses.
 * Only addresses confirmed on-chain are listed. Do not add guesses.
 */
export const ADDRESSES = {
  /** QUSDC stablecoin. ERC-20, 6 decimals, verified source on explorer. */
  QUSDC: "0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5",
  /** Wrapped QIE (router.WETH()). */
  WQIE: "0x0087904D95BEe9E5F24dc8852804b547981A9139",

  /** QIEDex: Uniswap V2-style. factory() of live pairs and router.factory() agree. */
  QIEDEX_FACTORY: "0x8E23128a5511223bE6c0d64106e2D4508C08398C",
  /** Router: tx.to of every sampled Swap; factory() and WETH() return the values above. Source not verified on explorer. */
  QIEDEX_ROUTER: "0x08cd2e72e156d8563b4351eb4065c262a9f553ef",

  /** QIELend: Compound v2 fork (CErc20, solc 0.5.16). Markets per github.com/qieadmin/qie-lend-sdk. */
  QIELEND_COMPTROLLER: "0x69a31E3D361C69B37463aa67Ef93067dC760fBD4",
  QIELEND_MARKETS: {
    QUSDC: "0x3EcD3b3fa22Cc251301BA78F4Ba014f78B6FE542",
    WQIE: "0x25A9bD97C90161A622a75A4Fd87ea0e7507324CA",
    WETH: "0x0b8F865dd5E822323F3B45554bdbC8De3715dA60",
    WBNB: "0xD072cDDc4e8A15EE532F7fB7AC583a3715b5261f",
  },

  /** QIE ID (.qie names): ERC-721 Enumerable, 13,842 names at check time. */
  QIE_ID_REGISTRY: "0x9aab56e7727af53A3131985BFB16d845319b7bdc",

  /** QIE Oracle feeds: Chainlink AggregatorV3 (latestRoundData), 8 decimals. */
  ORACLE: {
    QIE_USD: "0x3Bc617cF3A4Bb77003e4c556B87b13D556903D17",
    BTC_USD: "0x9E596d809a20A272c788726f592c0d1629755440",
    ETH_USD: "0x4bb7012Fbc79fE4Ae9B664228977b442b385500d",
    BNB_USD: "0x775A56117Fdb8b31877E75Ceeb68C96765b031e6",
    XRP_USD: "0x804582B1f8Fea73919e7c737115009f668f97528",
    SOL_USD: "0xe86999c8e6C8eeF71bebd35286bCa674E0AD7b21",
    XAUT_USD: "0x9aD0199a67588ee293187d26bA1BE61cb07A214c",
  },
} as const;

export const TOKEN_DECIMALS = { QUSDC: 6, WQIE: 18 } as const;

/** Event topics used by the verifier. */
export const TOPICS = {
  /** UniswapV2Pair Swap(address,uint256,uint256,uint256,uint256,address) */
  V2_SWAP: "0xd78ad95fa46c994b6551d0da85fc275fe613ce37657fb8d5e3d130840159d822",
  /** Compound CToken Mint(address minter, uint256 mintAmount, uint256 mintTokens) */
  CTOKEN_MINT: "0x4c209b5fc8ad50758f13e2e1088ba56a560dff690a1c6fef26394f4c03821c4f",
  /** ERC-20/721 Transfer */
  TRANSFER: "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
} as const;
