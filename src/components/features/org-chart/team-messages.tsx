import { useTranslation } from "react-i18next";
import type {
  NodeId,
  OrgNode,
  SessionTeam,
  Thread,
  ThreadEnd,
} from "#/api/director/types";
import { teamOfPlace } from "#/constants/org-chart";
import { useTeamMessages } from "#/hooks/query/use-team-messages";
import { I18nKey } from "#/i18n/declaration";
import { useMemberWords, useTeamTypes } from "./team-types";

interface TeamMessagesProps {
  node: OrgNode;
  /** What sessions have at the team: threads are kept per place. */
  places: SessionTeam[];
  /** The teams known to the page, to name the other side of a thread. */
  nodes?: ReadonlyMap<NodeId, OrgNode>;
}

/**
 * What the members around a team have written to each other: two of its
 * own, one of its own with one of a team directly below, and one of the
 * team above with one of its own. Read-only; the agents write these
 * themselves.
 */
export function TeamMessages({ node, places, nodes }: TeamMessagesProps) {
  const { t } = useTranslation("openhands");
  const types = useTeamTypes();
  const words = useMemberWords();
  const messages = useTeamMessages(places.map((place) => place.id));

  // The team's reports explain it when the team memory cannot be read.
  if (!messages.isSuccess) return null;

  // A thread names places; the page knows teams by their own ids.
  const teamOf = (id: NodeId) => nodes?.get(teamOfPlace(id));
  const titleOf = (id: NodeId) => teamOf(id)?.title ?? id;
  const here = (id: NodeId) => teamOfPlace(id) === node.id;
  // A member is called what the type of its own team calls it.
  const called = (end: ThreadEnd) =>
    words.label(types.member(end.member, teamOf(end.node_id)?.agent_type));
  const heading = (thread: Thread) => {
    // Of two teams, the member of the team above is the first.
    const [upper, lower] = thread.ends;
    const names = { first: called(upper), second: called(lower) };
    if (!here(upper.node_id)) {
      return t(
        thread.gives_work
          ? I18nKey.ORG_CHART$MESSAGES_WORK_ABOVE
          : I18nKey.ORG_CHART$MESSAGES_ABOVE,
        { ...names, team: titleOf(upper.node_id) },
      );
    }
    if (!here(lower.node_id)) {
      return t(
        thread.gives_work
          ? I18nKey.ORG_CHART$MESSAGES_WORK_BELOW
          : I18nKey.ORG_CHART$MESSAGES_BELOW,
        { ...names, team: titleOf(lower.node_id) },
      );
    }
    return t(I18nKey.ORG_CHART$MESSAGES_OWN, names);
  };
  const keyOf = (thread: Thread) =>
    thread.ends.map((end) => `${end.node_id}/${end.member}`).join("/");

  return (
    <section
      aria-label={t(I18nKey.ORG_CHART$MESSAGES_TITLE)}
      className="flex flex-col gap-2"
    >
      <h3 className="text-sm font-medium text-contrast">
        {t(I18nKey.ORG_CHART$MESSAGES_TITLE)}
      </h3>
      {messages.data.length === 0 ? (
        <p className="text-xs text-muted">
          {t(I18nKey.ORG_CHART$MESSAGES_EMPTY)}
        </p>
      ) : (
        messages.data.map((thread) => (
          <div
            key={keyOf(thread)}
            role="group"
            aria-label={heading(thread)}
            className="flex flex-col gap-1.5"
          >
            <h4 className="text-xs font-medium text-text-secondary">
              {heading(thread)}
            </h4>
            <ul className="flex flex-col gap-1.5 text-xs text-text-secondary">
              {thread.messages.map((message) => (
                <li
                  key={`${message.sender}-${message.at}`}
                  className="flex flex-col"
                >
                  <span className="whitespace-pre-wrap break-words">
                    {message.text}
                  </span>
                  <span className="text-muted">
                    {words.label(types.member(message.sender))}
                    {" · "}
                    <time dateTime={message.at}>
                      {new Date(message.at).toLocaleString()}
                    </time>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
