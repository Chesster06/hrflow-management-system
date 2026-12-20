import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { searchHelp, starterGuides } from './HelpGuides'
import './HelpAndSupportPage.css'

const pageSize = 6
const commonQuestions = starterGuides.slice(0, 4)

export function HelpAndSupportPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const searching = Boolean(searchTerm.trim())
  const results = useMemo(() => searchHelp(searchTerm), [searchTerm])

  function updateSearch(value: string) {
    setSearchTerm(value)
    setLimit(pageSize)
  }

  return (
    <main className="page-content help-page">
      <section className="help-hero" aria-labelledby="help-title">
        <span className="help-eyebrow">HELP CENTER</span>
        <h1 id="help-title">How can we help?</h1>
        <p>Search our guides, start with the basics, or find an answer to your question.</p>
        <label className="help-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search help center</span>
          <input
            aria-label="Search help center"
            value={searchTerm}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="Search by topic, page or question"
          />
          {searchTerm ? (
            <button className="help-search-clear" type="button" aria-label="Clear help search" onClick={() => updateSearch('')}>×</button>
          ) : (
            <kbd>⌘ K</kbd>
          )}
        </label>
        <div className="help-common-questions" aria-label="Common questions">
          <span>Common questions:</span>
          {commonQuestions.map(({ question }) => (
            <button className="help-topic-chip" type="button" key={question} onClick={() => updateSearch(question)}>
              <Search size={12} aria-hidden="true" />
              {question}
            </button>
          ))}
        </div>
      </section>

      <section className="help-question-section" aria-labelledby="help-question-title">
        <div className="help-section-heading">
          <div>
            <h2 id="help-question-title">{searching ? 'Search results' : 'New to HRFlow? Start here'}</h2>
            <p>{searching ? 'Showing the closest matches first.' : 'Quick answers for the most common HRFlow tasks.'}</p>
          </div>
          <span role="status">{searching ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'For everyone'}</span>
        </div>
        {results.length > 0 ? (
          <div className="help-question-grid">
            {results.slice(0, limit).map((item, index) => (
              <article className="help-question" key={item.question}>
                <span className="help-question-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="help-empty-state">
            <strong>No guides found</strong>
            <p>Try a different search term or browse the common questions above.</p>
          </div>
        )}
        {results.length > limit && (
          <button className="outline-button" type="button" onClick={() => setLimit(limit + pageSize)}>
            Show more results
          </button>
        )}
      </section>
    </main>
  )
}
