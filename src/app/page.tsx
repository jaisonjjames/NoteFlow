
"use client"

import React, { useState, useEffect } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useFirebaseConfigured } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, query, where, orderBy, addDoc, serverTimestamp, deleteDoc, doc, Query } from 'firebase/firestore';
import { NoteSidebar, Note } from '@/components/note-sidebar';
import { NoteEditor } from '@/components/note-editor';
import { Loader2, Plus, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function HomePage() {
  const { user, loading: authLoading } = useUser();
  const firestore = useFirestore();
  const firebaseConfigured = useFirebaseConfigured();
  const router = useRouter();
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseConfigured) {
      return;
    }

    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [firebaseConfigured, user, authLoading, router]);

  const notesQuery = useMemoFirebase((): Query<Note> | null => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, 'notes'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    ) as Query<Note>;
  }, [user, firestore]);

  const { data: notes, loading: loadingNotes } = useCollection<Note>(notesQuery);

  const handleNewNote = () => {
    if (!user || !firestore) return;
    const data = {
      title: '',
      content: '',
      tags: [],
      userId: user.uid,
      createdAt: serverTimestamp(),
    };
    
    addDoc(collection(firestore, 'notes'), data)
      .then((docRef) => {
        setSelectedNoteId(docRef.id);
      })
      .catch(async () => {
        const permissionError = new FirestorePermissionError({
          path: 'notes',
          operation: 'create',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleDeleteNote = (id: string) => {
    if (!firestore) return;
    if (confirm('Are you sure you want to delete this note?')) {
      const docRef = doc(firestore, 'notes', id);
      deleteDoc(docRef)
        .then(() => {
          if (selectedNoteId === id) setSelectedNoteId(null);
        })
        .catch(async () => {
          const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'delete',
          });
          errorEmitter.emit('permission-error', permissionError);
        });
    }
  };

  if (authLoading || loadingNotes) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!firebaseConfigured) {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="max-w-xl border-2 rounded-none p-8 space-y-4">
          <h1 className="text-3xl font-headline tracking-tighter">Finish Firebase setup</h1>
          <p className="text-muted-foreground font-body leading-relaxed">
            NoteFlow needs Firebase environment variables before authentication and notes can load locally.
          </p>
          <p className="text-sm font-body text-muted-foreground">
            Add these to your local environment: <code>NEXT_PUBLIC_FIREBASE_API_KEY</code>, <code>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</code>, <code>NEXT_PUBLIC_FIREBASE_PROJECT_ID</code>, <code>NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET</code>, <code>NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID</code>, and <code>NEXT_PUBLIC_FIREBASE_APP_ID</code>.
          </p>
        </div>
      </main>
    );
  }

  const filteredNotes = notes.filter(note => {
    const matchesSearch = (note.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           note.content.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesTag = selectedTag ? note.tags.includes(selectedTag) : true;
    return matchesSearch && matchesTag;
  });

  const selectedNote = notes.find(n => n.id === selectedNoteId);

  return (
    <main className="flex h-screen bg-white">
      <NoteSidebar
        notes={filteredNotes}
        selectedNoteId={selectedNoteId}
        onSelectNote={setSelectedNoteId}
        onNewNote={handleNewNote}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
      />
      
      <section className="flex-1 flex flex-col overflow-hidden relative">
        {selectedNote ? (
          <NoteEditor 
            note={selectedNote} 
            onDelete={handleDeleteNote}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
            <div className="h-20 w-20 bg-accent rounded-full flex items-center justify-center">
              <PenLine className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-headline tracking-tighter">Clarify your thoughts</h2>
              <p className="text-muted-foreground font-body max-w-md">
                Select a note from the sidebar or create a new one to begin your distraction-free writing session.
              </p>
            </div>
            <Button onClick={handleNewNote} className="rounded-none font-headline px-8">
              <Plus className="mr-2 h-4 w-4" /> Start Writing
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
