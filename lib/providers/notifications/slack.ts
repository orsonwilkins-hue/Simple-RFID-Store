import "server-only";
import type { FulfillmentOrder } from "../fulfillment/types";
import type { OrderNotifier } from "./types";

/**
 * Posts a rich "new store order" alert to Slack via chat.postMessage (bot token),
 * so the team sees what to pack and where to ship it. Fails soft — a Slack outage
 * must never break order processing.
 */
export class SlackOrderNotifier implements OrderNotifier {
  readonly name = "slack";

  constructor(
    private token: string,
    private channel: string,
  ) {}

  async notifyNewOrder(order: FulfillmentOrder): Promise<void> {
    try {
      const res = await fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          channel: this.channel,
          text: `🛒 New store order ${order.storefrontOrderId} — ${money(order.totalCents)}`,
          blocks: buildBlocks(order),
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        console.error(`[slack] chat.postMessage failed: ${data.error}`);
      }
    } catch (err) {
      console.error("[slack] notify failed:", (err as Error).message);
    }
  }
}

function money(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function humanMethod(method?: string): string {
  if (method === "us_bank_account" || method === "ach") return "Bank account (ACH)";
  if (method === "card") return "Credit card";
  return method || "—";
}

function buildBlocks(order: FulfillmentOrder) {
  const s = order.shipping;
  const shipTo = [
    s.address,
    [s.city, s.state].filter(Boolean).join(", "),
    s.postalCode,
    s.country,
  ]
    .filter(Boolean)
    .join("\n");

  const contents =
    order.lines
      .map((l) => `• ${l.name} × ${l.qty} — ${money(l.unitAmountCents * l.qty)}`)
      .join("\n") || "—";

  const blocks: object[] = [
    {
      type: "header",
      text: { type: "plain_text", text: `🛒 New store order — ${order.storefrontOrderId}`, emoji: true },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Company:*\n${order.company || "—"}` },
        { type: "mrkdwn", text: `*Contact:*\n${order.contactName || "—"}` },
        { type: "mrkdwn", text: `*Email:*\n${order.contactEmail || "—"}` },
        { type: "mrkdwn", text: `*Payment method:*\n${humanMethod(order.payment?.methodType)}` },
        { type: "mrkdwn", text: `*Order total:*\n${money(order.totalCents)}` },
        { type: "mrkdwn", text: `*Shipping paid:*\n${money(order.shippingCents)}${order.selectedRate?.carrier ? ` (${order.selectedRate.carrier} ${order.selectedRate.service ?? ""})` : ""}` },
      ],
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: `*Ship to:*\n${shipTo || "—"}` },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: `*Package contents:*\n${contents}` },
    },
  ];

  if (order.invoiceUrl) {
    blocks.push({
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "📄 View invoice", emoji: true },
          url: order.invoiceUrl,
        },
      ],
    });
  }

  return blocks;
}
