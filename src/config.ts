export interface Config {
  csvOrderSpotHistoryDir: string;
  csvOrderFutureHistoryDir: string;
  csvDepositFiatHistoryDir: string;
  csvBuyCryptoHistoryDir: string;
  csvConvertHistoryDir: string;
  csvDefaultFilePath: string;
  outputFile: string;
  csvHeader: string[];
  supportedFileExtensions: string[];
  maxLogLength: number;
  usdAssets: string[];
  eurAssets: string[];
}

export const config: Config = {
  csvOrderSpotHistoryDir: "./csv/order-spot-history",
  csvOrderFutureHistoryDir: "./csv/order-future-history",
  csvDepositFiatHistoryDir: "./csv/deposit-fiat-history",
  csvBuyCryptoHistoryDir: "./csv/buy-crypto-history",
  csvConvertHistoryDir: "./csv/convert-history",
  csvDefaultFilePath: "./csv/default.csv",
  outputFile: "./result.csv",
  csvHeader: [
    "Date",
    "Type",
    "Valeur",
    "Devise de l'opération",
    "Montant brut",
    "Montant brut en devise",
    "Taux de change",
    "Frais",
    "Impôts / Taxes",
    "Parts",
    "ISIN",
    "WKN",
    "Symbole boursier",
    "Nom du titre",
    "Note",
  ],
  supportedFileExtensions: [".csv"],
  maxLogLength: 100,
  usdAssets: ["USDT", "USDC", "BUSD"],
  eurAssets: ["EUR"],
};
