import { useEffect, useState } from "react";
import { addDoc, collection, onSnapshot, query, updateDoc, doc, deleteDoc, Timestamp } from "firebase/firestore";
import { auth, db } from "./config/firebase";
import giff from '/load.gif';
import { signOut } from "firebase/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faEdit, faStar, faTags, faList, faMagic, faX } from "@fortawesome/free-solid-svg-icons";
import { summarizeNote, extractTags, extractKeyPoints, improveNote } from "./services/aiService";

function Notes({ credentials }) {
  const [notes, setNotes] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiAction, setAiAction] = useState(null);

  useEffect(() => {
    if (!credentials?.uid) {
      setNotes([]);
      return;
    }
    
    // Initialize with empty array immediately to show the form
    setNotes([]);
    
    // Check if db is available
    if (!db) {
      console.warn('Firestore database is not available. Please configure it in Firebase Console.');
      setNotes([]);
      return;
    }
    
    try {
      const notesCollRef = collection(db, `notes/${credentials.uid}/items`);
      const q = query(notesCollRef);
      const notesUnsub = onSnapshot(
        q,
        snapshot => {
          try {
            const notesArray = snapshot.docs.map(doc => ({ 
              id: doc.id, 
              ...doc.data(),
              createdAt: doc.data().createdAt?.toDate(),
              updatedAt: doc.data().updatedAt?.toDate()
            }));
            // Sort by updatedAt (most recent first)
            notesArray.sort((a, b) => {
              const aTime = a.updatedAt || a.createdAt || new Date(0);
              const bTime = b.updatedAt || b.createdAt || new Date(0);
              return bTime - aTime;
            });
            setNotes(notesArray);
          } catch (err) {
            console.error('Error processing notes:', err);
            setNotes([]);
          }
        },
        err => {
          console.error('Firestore connection error: ', err);
          console.warn('Firestore may not be configured. Notes will work in offline mode.');
          // Set to empty array on error so user can still use the app
          setNotes([]);
        }
      );
      return () => {
        try {
          notesUnsub();
        } catch (err) {
          console.error('Error unsubscribing:', err);
        }
      };
    } catch (err) {
      console.error('Error setting up Firestore listener:', err);
      setNotes([]);
    }
  }, [credentials?.uid]);

  const handleAIAction = async (action, noteId) => {
    // Find the current note from the notes array to ensure we have the latest data
    const note = notes.find(n => n.id === noteId);
    if (!note) {
      alert('Note not found');
      return;
    }
    
    if (!note.content?.trim()) {
      alert('Note content is required for AI features');
      return;
    }

    setAiLoading(true);
    setShowAI(true);
    setAiAction(action);
    setAiResult(null);

    try {
      let result;
      switch (action) {
        case 'summarize':
          result = await summarizeNote(note.content);
          setAiResult({ type: 'summary', content: result });
          break;
        case 'tags':
          const tags = await extractTags(note.content);
          setAiResult({ type: 'tags', content: tags });
          // Auto-update note with tags
          if (tags.length > 0 && db && credentials?.uid) {
            const noteDocRef = doc(db, `notes/${credentials.uid}/items`, noteId);
            await updateDoc(noteDocRef, { 
              tags: tags,
              updatedAt: Timestamp.now()
            });
          }
          break;
        case 'keypoints':
          const points = await extractKeyPoints(note.content);
          setAiResult({ type: 'keypoints', content: points });
          break;
        case 'improve':
          const improved = await improveNote(note.content);
          setAiResult({ type: 'improved', content: improved });
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('AI action error:', error);
      setAiResult({ type: 'error', content: 'Failed to process. Please try again.' });
    } finally {
      setAiLoading(false);
    }
  };

  const applyImprovedContent = async () => {
    if (!editingNote || !aiResult?.content || !db || !credentials?.uid) return;
    
    try {
      const noteDocRef = doc(db, `notes/${credentials.uid}/items`, editingNote.id);
      await updateDoc(noteDocRef, { 
        content: aiResult.content,
        updatedAt: Timestamp.now()
      });
      setShowAI(false);
      setAiResult(null);
      setEditingNote(null);
    } catch (error) {
      console.error('Error applying improved content:', error);
      alert('Failed to update note. Please try again.');
    }
  };

  // Show loading only on initial mount, not when notes is empty array
  if (notes === null) {
    return (
      <div className="loading-state">
        <img src={giff} alt="Loading notes" />
      </div>
    );
  }

  return (
    <section className="notes-panel">
      <header className="notes-header">
        <div>
          <h3 className="notes-title">Your Notes</h3>
          <p className="notes-subtitle">{credentials?.email || 'User'}</p>
        </div>
        <button className="secondary-btn" type="button" onClick={() => signOut(auth)}>Sign Out</button>
      </header>

      {/* AI Result Modal */}
      {showAI && (
        <div className="ai-modal-overlay" onClick={() => setShowAI(false)}>
          <div className="ai-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ai-modal-header">
              <h4>AI Result</h4>
              <button className="icon-btn" onClick={() => setShowAI(false)}>
                <FontAwesomeIcon icon={faX} />
              </button>
            </div>
            <div className="ai-modal-content">
              {aiLoading ? (
                <div className="ai-loading">Processing with AI...</div>
              ) : aiResult ? (
                <>
                  {aiResult.type === 'summary' && (
                    <div>
                      <h5>Summary:</h5>
                      <p>{aiResult.content}</p>
                    </div>
                  )}
                  {aiResult.type === 'tags' && (
                    <div>
                      <h5>Extracted Tags:</h5>
                      <div className="tags-container">
                        {aiResult.content.map((tag, idx) => (
                          <span key={idx} className="tag">{tag}</span>
                        ))}
                      </div>
                      <p className="ai-info">Tags have been added to your note!</p>
                    </div>
                  )}
                  {aiResult.type === 'keypoints' && (
                    <div>
                      <h5>Key Points:</h5>
                      <ul>
                        {aiResult.content.map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiResult.type === 'improved' && (
                    <div>
                      <h5>Improved Content:</h5>
                      <textarea 
                        className="field-input" 
                        value={aiResult.content} 
                        onChange={(e) => setAiResult({...aiResult, content: e.target.value})}
                        rows="10"
                      />
                      <button className="primary-btn" onClick={applyImprovedContent} style={{marginTop: '1rem'}}>
                        Apply to Note
                      </button>
                    </div>
                  )}
                  {aiResult.type === 'error' && (
                    <div>
                      <p style={{color: '#ef4444'}}>{aiResult.content}</p>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Notes List */}
      <div className="notes-list" role="list">
        {notes.length === 0 ? (
          <div className="empty-state">No notes found. Create your first note below!</div>
        ) : (
          notes.map(note => (
            <div className="note-item" key={note.id} role="listitem">
              <div className="note-content">
                <h4 className="note-title">{note.title || 'Untitled'}</h4>
                <p className="note-preview">
                  {note.content?.substring(0, 150) || 'No content'}
                  {note.content?.length > 150 && '...'}
                </p>
                {note.tags && note.tags.length > 0 && (
                  <div className="tags-container">
                    {note.tags.map((tag, idx) => (
                      <span key={idx} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
                {note.aiSummary && (
                  <div className="ai-summary">
                    <strong>AI Summary:</strong> {note.aiSummary}
                  </div>
                )}
                <div className="note-meta">
                  {note.updatedAt && (
                    <span>Updated: {note.updatedAt.toLocaleDateString()}</span>
                  )}
                </div>
              </div>
              <div className="note-actions">
                <button
                  className="icon-btn edit-btn"
                  type="button"
                  aria-label="Edit note"
                  onClick={() => {
                    // Find current note from array to ensure we have latest data
                    const currentNote = notes.find(n => n.id === note.id) || note;
                    setEditingNote(currentNote);
                    setNewTitle(currentNote.title || '');
                    setNewContent(currentNote.content || '');
                  }}
                >
                  <FontAwesomeIcon icon={faEdit} />
                </button>
                <div className="ai-actions">
                  <button
                    className="icon-btn ai-btn"
                    type="button"
                    aria-label="AI Summarize"
                    onClick={() => handleAIAction('summarize', note.id)}
                    title="Summarize"
                  >
                    <FontAwesomeIcon icon={faStar} />
                  </button>
                  <button
                    className="icon-btn ai-btn"
                    type="button"
                    aria-label="Extract Tags"
                    onClick={() => handleAIAction('tags', note.id)}
                    title="Extract Tags"
                  >
                    <FontAwesomeIcon icon={faTags} />
                  </button>
                  <button
                    className="icon-btn ai-btn"
                    type="button"
                    aria-label="Key Points"
                    onClick={() => handleAIAction('keypoints', note.id)}
                    title="Key Points"
                  >
                    <FontAwesomeIcon icon={faList} />
                  </button>
                  {editingNote?.id === note.id && (
                    <button
                      className="icon-btn ai-btn"
                      type="button"
                      aria-label="Improve Note"
                      onClick={() => handleAIAction('improve', note.id)}
                      title="Improve with AI"
                    >
                      <FontAwesomeIcon icon={faMagic} />
                    </button>
                  )}
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={`Delete ${note.title}`}
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this note?')) {
                      if (db && credentials?.uid) {
                        const noteDocRef = doc(db, `notes/${credentials.uid}/items`, note.id);
                        deleteDoc(noteDocRef).catch(error => {
                          console.error('Error deleting note:', error);
                          alert('Failed to delete note. Please try again.');
                        });
                      }
                    }
                  }}
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Note Form */}
      <form
        className="note-form"
        onSubmit={async ev => {
          ev.preventDefault();
          if (!newTitle.trim() || !credentials?.uid) return;
          
          try {
            if (!db) {
              alert('Firestore database is not configured. Please enable it in Firebase Console.');
              return;
            }
            
            const notesCollRef = collection(db, `notes/${credentials.uid}/items`);
            
            if (editingNote) {
              // Update existing note
              const noteDocRef = doc(db, `notes/${credentials.uid}/items`, editingNote.id);
              await updateDoc(noteDocRef, { 
                title: newTitle,
                content: newContent,
                updatedAt: Timestamp.now()
              });
              setEditingNote(null);
            } else {
              // Create new note
              await addDoc(notesCollRef, { 
                title: newTitle, 
                content: newContent,
                tags: [],
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
              });
            }
            
            setNewTitle("");
            setNewContent("");
          } catch (error) {
            console.error('Error saving note:', error);
            alert('Failed to save note. Please make sure Firestore is configured in Firebase Console.');
          }
        }}
      >
        <div className="form-field">
          <label className="field-label" htmlFor="note-title">Title</label>
          <input
            className="field-input"
            id="note-title"
            type="text"
            placeholder="Note title"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="field-label" htmlFor="note-content">Content</label>
          <textarea
            className="field-input"
            id="note-content"
            placeholder="Write your note here..."
            value={newContent}
            onChange={e => setNewContent(e.target.value)}
            rows="6"
          />
        </div>
        <div className="form-actions">
          {editingNote && (
            <button 
              className="secondary-btn" 
              type="button"
              onClick={() => {
                setEditingNote(null);
                setNewTitle("");
                setNewContent("");
              }}
            >
              Cancel
            </button>
          )}
          <button className="primary-btn" type="submit">
            {editingNote ? 'Update Note' : 'Add Note'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default Notes;

