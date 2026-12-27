# Binance to Portfolio Performance

Converts Binance CSV exports to files that Portfolio Performance (in French) can import.

## Usage

1. Run `pnpm install`.
2. Put the Binance exports in the folders below. Periods may overlap: duplicates are removed.
3. Run `pnpm generate`.
4. In Portfolio Performance, import each file with its own type:
   - `result-portfolio.csv`: portfolio transactions (buys, sells, deliveries)
   - `result-account.csv`: account transactions (deposits, futures results, interest, fees)

If anything cannot be read or priced, the command fails and writes nothing.

| Folder | Binance export |
| --- | --- |
| `csv/order-spot-history` | [Order spot](https://www.binance.com/en/my/orders/exchange/tradeorder) |
| `csv/order-future-history` | [Order futures](https://www.binance.com/en/my/orders/futures/orderhistory) |
| `csv/convert-history` | [Convert](https://www.binance.com/en/my/orders/convert/history) |
| `csv/deposit-fiat-history` | [Deposit fiat](https://www.binance.com/en/my/wallet/exchange/buysell-history?type=deposit) |
| `csv/buy-crypto-history` | [Buy crypto](https://www.binance.com/en/my/wallet/exchange/buysell-history?type=buy) |
| `csv/transaction-history` | Complete transaction history, in French |

The spot order export may be in English or French. Keep the time zone, such as `(UTC+1)`, in the name of French files.
Export it again when open orders have been executed: the newest state of each order wins.

Manual entries go in `csv/default.csv` (see `csv/default.example.csv`).

## Good to know

- Dates are written in UTC.
- USDT, USDC and BUSD count as dollars in cash, converted to EUR at the daily rate.
- Futures are imported as realized profit (`Intérêts`) or loss (`Frais d'Intérêts`), trading and funding fees come from the transaction history.
- The complete transaction history adds what the other exports lack: fees, interest, airdrops, trading bots, small assets swept into BNB and direct card purchases. Its trades, deposits and withdrawals are ignored.
- Fees, interest and rewards are grouped by month. Fees paid in coins leave the portfolio for 0 EUR.
- An airdrop received before its listing is valued at its first price within 30 days, or 0.01 EUR when Binance never listed it.
- Coins and dollars sent to or from other wallets are not imported.
- Coin names are listed in `src/crypto/names.ts`; other coins use their ticker.

## Development

`pnpm test` and `pnpm typecheck`
