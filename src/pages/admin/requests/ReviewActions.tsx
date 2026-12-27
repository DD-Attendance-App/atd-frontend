import type { useAdminRequests } from './useAdminRequests'

type Props = {
  id: string
  actions: ReturnType<typeof useAdminRequests>['actions']
  mobile?: boolean
}

export function ReviewActions({ id, actions, mobile }: Props) {
  const { allowed, pending, review, start, submit, cancel } = actions
  if (!allowed) return null
  const approve = mobile ? 'm3-btn m3-btn--primary' : 'btn btn--primary'
  const reject = mobile ? 'm3-btn m3-btn--tonal' : 'btn btn--danger'
  const buttons = mobile ? { display: 'flex', gap: 8, marginTop: 12 } : undefined
  const layout = mobile ? undefined : 'req-card__actions'
  const style = mobile ? { flex: 1 } : undefined
  if (review?.preview.expected.id !== id) {
    const yes = <button className={approve} type="button" style={style} disabled={pending}
      onClick={() => void start(id, 'approved')}>Approve</button>
    const no = <button className={reject} type="button" style={style} disabled={pending}
      onClick={() => void start(id, 'rejected')}>Reject</button>
    return <div className={layout} style={buttons}>{mobile ? yes : no}{mobile ? no : yes}</div>
  }

  const { target, days, expected } = review.preview
  const applying = review.decision === 'approved'
  const existing = Object.entries(expected.marks)
  const blank = days - existing.length
  return (
    <div>
      <p>{expected.request_type.replace(/_/g, ' ')} · {expected.date_from}{expected.date_to && ` to ${expected.date_to}`}</p>
      {applying ? (
        <>
          <p>Apply {target} on {days} {days === 1 ? 'day' : 'days'}
            {expected.request_type === 'ot_claim' && expected.ot_hours != null && ` with ${expected.ot_hours} OT hours per day`}.
            {' '}{blank} currently blank.
          </p>
          {existing.length > 0 && (
            <>
              <strong>Review existing marks before replacing them</strong>
              <ul>
                {existing.map(([date, row]) => (
                  <li key={date}>{date} · {row.status}{row.ot_hours != null && ` · ${row.ot_hours} OT hours`}</li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : <p>Reject this request and leave attendance unchanged?</p>}
      <div className={layout} style={buttons}>
        <button type="button" style={style} className={applying ? approve : reject} disabled={pending}
          onClick={() => void submit()}>{applying ? 'Confirm approval' : 'Confirm rejection'}</button>
        <button type="button" style={style} className={mobile ? reject : 'btn btn--ghost'} disabled={pending}
          onClick={cancel}>Cancel</button>
      </div>
    </div>
  )
}
