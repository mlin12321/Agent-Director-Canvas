import { useTranslation } from "react-i18next";
import type { Merge, MergeItem, NodeId, OrgNode } from "#/api/director/types";
import { I18nKey } from "#/i18n/declaration";
import { useMemberWords, useTeamTypes } from "./team-types";

const USE_KEYS = {
  org: I18nKey.ORG_CHART$MERGE_USE_ORG,
  session: I18nKey.ORG_CHART$MERGE_USE_SESSION,
  replacement: I18nKey.ORG_CHART$MERGE_USE_REPLACEMENT,
} as const;

interface MergeWaitsProps {
  /** What the session is called. */
  title: string;
  session: string;
  merge: Merge;
  /** The type of the team the work is reviewed at, which names who settles. */
  agentType?: string | null;
  nodes?: ReadonlyMap<NodeId, OrgNode>;
}

/**
 * What waits of the work a session submitted before it is the org's: what
 * each member of the team that reviews it has to settle, with what was
 * decided, and how far it has come.
 */
export function MergeWaits({
  title,
  session,
  merge,
  agentType,
  nodes,
}: MergeWaitsProps) {
  const { t } = useTranslation("openhands");
  const types = useTeamTypes();
  const words = useMemberWords();
  const items = merge.items ?? [];
  // Each item names the member that settles it; members in the order
  // their first item comes.
  const gates = [...new Set(items.map((item) => item.gate))];
  if (!items.length && !merge.code_landed && !merge.org_queued) return null;
  const titleOf = (id: NodeId) => nodes?.get(id)?.title ?? id;

  const name = (item: MergeItem) => {
    if (item.kind === "team") return item.title || item.key;
    const path = item.key || "/";
    return item.kind === "document"
      ? t(I18nKey.ORG_CHART$MERGE_DOCUMENT, { document: item.document, path })
      : t(I18nKey.ORG_CHART$MERGE_FILE, { path });
  };

  return (
    <section data-testid={`merge-${session}`} className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-text-secondary">{title}</h3>
      {merge.code_landed ? (
        <p role="status" className="text-xs text-feedback-warning">
          {t(I18nKey.ORG_CHART$MERGE_CODE_IN)}
        </p>
      ) : null}
      {merge.org_queued ? (
        <p role="status" className="text-xs text-feedback-warning">
          {t(I18nKey.ORG_CHART$MERGE_QUEUED)}
        </p>
      ) : null}
      {gates.map((gate) => {
        const waiting = items.filter((item) => item.gate === gate);
        if (!waiting.length) return null;
        return (
          <div key={gate} className="flex flex-col gap-1">
            <h4 className="text-xs text-muted">
              {t(I18nKey.ORG_CHART$MERGE_FOR, {
                member: words.lead(types.member(gate, agentType)),
              })}
            </h4>
            <ul className="flex flex-col gap-1 text-xs">
              {waiting.map((item) => (
                <li key={`${item.kind} ${item.document ?? ""} ${item.key}`}>
                  <span className="break-words text-contrast">
                    {name(item)}
                  </span>
                  {item.kind !== "code" ? (
                    <>
                      <span className="block whitespace-pre-wrap break-words text-muted">
                        {t(I18nKey.ORG_CHART$MERGE_SESSION, {
                          what: item.session ?? "",
                        })}
                      </span>
                      <span className="block whitespace-pre-wrap break-words text-muted">
                        {t(I18nKey.ORG_CHART$MERGE_ORG, {
                          what: item.org ?? "",
                        })}
                      </span>
                    </>
                  ) : null}
                  {item.moved_to ? (
                    <span className="block text-muted">
                      {t(I18nKey.ORG_CHART$MERGE_MOVED, {
                        team: titleOf(item.moved_to),
                      })}
                    </span>
                  ) : null}
                  {item.settled_with_teams ? (
                    <span
                      className={
                        item.use
                          ? "block text-text-secondary"
                          : "block text-feedback-warning"
                      }
                    >
                      {t(
                        item.use
                          ? USE_KEYS[item.use]
                          : I18nKey.ORG_CHART$MERGE_UNDECIDED,
                      )}
                    </span>
                  ) : null}
                  {item.under ? (
                    <span className="block text-muted">
                      {t(I18nKey.ORG_CHART$MERGE_PLACED, {
                        team: titleOf(item.under),
                      })}
                    </span>
                  ) : null}
                  {item.named ? (
                    <span className="block text-muted">
                      {t(I18nKey.ORG_CHART$MERGE_NAMED, { name: item.named })}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
