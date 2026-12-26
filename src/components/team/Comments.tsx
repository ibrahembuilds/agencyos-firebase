import { formatDistanceToNow } from "date-fns";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import { QueryState } from "@/components/app/QueryState";
import { TextAreaField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useRemove } from "@/data/crud";
import { useComments, type CommentSubject } from "@/data/queries";
import { memberName, useTeam } from "@/data/team";
import { Avatar } from "./Avatar";

/** What the team says about a task or a project. */
export function Comments({ on }: { on: CommentSubject }) {
  const comments = useComments(on);
  const { me, isAdmin, find } = useTeam();
  const insert = useInsert("comments");
  const remove = useRemove("comments");
  const [body, setBody] = useState("");

  return (
    <div className="space-y-4">
      <QueryState query={comments}>
        {(comments) => (
          <ul className="space-y-4 empty:hidden">
            {comments.map((comment) => {
              const author = find(comment.author_id);
              const name = author ? memberName(author) : "Someone who left";
              const mine = !!me && comment.author_id === me.user_id;
              return (
                <li key={comment.id} className="flex gap-3 text-sm">
                  <Avatar member={author} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap gap-x-2">
                      <span className="font-medium text-foreground">{name}</span>
                      <time dateTime={comment.created_at} className="text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                      </time>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-foreground">
                      {comment.body}
                    </p>
                  </div>
                  <span className="-my-1.5">
                    <ActionMenu
                      of={`the comment by ${name}`}
                      actions={[
                        (mine || isAdmin) && {
                          label: "Delete",
                          icon: Trash2,
                          confirm: deletion("this comment"),
                          onSelect: () => remove.mutate(comment.id),
                        },
                      ]}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          insert.mutate({ ...on, body: body.trim() }, { onSuccess: () => setBody("") });
        }}
      >
        <TextAreaField label="Add a comment" rows={2} value={body} onChange={setBody} />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={!body.trim() || insert.isPending}
        >
          {insert.isPending ? "Sending…" : "Comment"}
        </Button>
      </form>
    </div>
  );
}
