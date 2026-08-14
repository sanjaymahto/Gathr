import { MIN_PEOPLE_SEARCH_QUERY_LENGTH } from '@gathr/shared'
import { usePeopleSearch } from '../../hooks/usePeople'
import { PeopleResultRow } from './PeopleResultRow'

type PeopleSearchResultsProps = {
  query: string
}

export const PeopleSearchResults = ({ query }: PeopleSearchResultsProps) => {
  const trimmed = query.trim()
  const { data, isFetching, isError } = usePeopleSearch(trimmed)
  const enabled = trimmed.length >= MIN_PEOPLE_SEARCH_QUERY_LENGTH

  if (!enabled) return null

  const people = data?.people ?? []

  return (
    <section
      aria-label="People search results"
      className="neo m-[10px] mb-6 overflow-visible rounded-2xl p-5 sm:mb-8 sm:p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-accent">People</h3>
          <p className="mt-1 text-sm text-accent-muted">
            Writers matching your search. Follow them to see their My Space articles in your feed.
          </p>
        </div>
        {isFetching && (
          <span className="shrink-0 text-xs text-accent-muted" aria-live="polite">
            Searching…
          </span>
        )}
      </div>

      {isError && (
        <p className="rounded-xl neo-inset px-3 py-2 text-sm text-accent-muted">
          Couldn’t search people right now.
        </p>
      )}

      {!isError && !isFetching && people.length === 0 && (
        <p className="rounded-xl neo-inset px-3 py-2 text-sm text-accent-muted">
          No writers match “{trimmed}”. Try a username or name.
        </p>
      )}

      {people.length > 0 && (
        <ul className="space-y-3">
          {people.map((person) => (
            <li key={person.username}>
              <PeopleResultRow person={person} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
