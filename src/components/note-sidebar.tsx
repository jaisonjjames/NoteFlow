
"use client"

import React from 'react';
import { Plus, Search, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface Note {
  id: string;
  title: string;
  content: string;
  summary?: string;
  tags: string[];
  createdAt: any;
  userId: string;
  archived?: boolean;
}

interface NoteSidebarProps {
  notes: Note[];
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onNewNote: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedTag: string | null;
  setSelectedTag: (tag: string | null) => void;
}

export function NoteSidebar({
  notes,
  selectedNoteId,
  onSelectNote,
  onNewNote,
  searchQuery,
  setSearchQuery,
  selectedTag,
  setSelectedTag
}: NoteSidebarProps) {
  const router = useRouter();
  const auth = useAuth();
  
  const allTags = Array.from(new Set(notes.flatMap(n => n.tags)));

  const handleLogout = async () => {
    if (!auth) {
      router.push('/login');
      return;
    }

    await signOut(auth);
    router.push('/login');
  };

  return (
    <aside className="w-80 border-r h-screen flex flex-col bg-sidebar-background overflow-hidden">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-headline text-xl tracking-tighter">NoteFlow</h1>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="h-8 w-8">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        
        <Button 
          onClick={onNewNote}
          className="w-full justify-start rounded-none font-headline gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Note
        </Button>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes..."
            className="pl-8 rounded-none border-foreground/10 focus-visible:ring-primary h-9 bg-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="px-4 pb-2 border-b">
        <div className="flex items-center gap-2 overflow-x-auto py-2 no-scrollbar">
          <button
            onClick={() => setSelectedTag(null)}
            className={cn(
              "text-xs px-2 py-1 border whitespace-nowrap font-headline transition-colors",
              selectedTag === null ? "bg-primary text-primary-foreground border-primary" : "bg-white hover:bg-accent"
            )}
          >
            All
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={cn(
                "text-xs px-2 py-1 border whitespace-nowrap font-headline transition-colors",
                selectedTag === tag ? "bg-primary text-primary-foreground border-primary" : "bg-white hover:bg-accent"
              )}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="divide-y divide-border">
          {notes.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground font-body text-sm italic">
              No notes yet. Start writing...
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                onClick={() => onSelectNote(note.id)}
                className={cn(
                  "p-4 cursor-pointer transition-colors border-l-4",
                  selectedNoteId === note.id 
                    ? "bg-accent/50 border-l-primary" 
                    : "hover:bg-accent/30 border-l-transparent"
                )}
              >
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-headline font-medium text-sm line-clamp-1 leading-tight">
                    {note.title || "Untitled Note"}
                  </h3>
                  <span className="text-[10px] text-muted-foreground font-headline uppercase whitespace-nowrap ml-2">
                    {note.createdAt?.toDate ? note.createdAt.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 font-body leading-relaxed mb-2">
                  {note.content || "No content..."}
                </p>
                <div className="flex flex-wrap gap-1">
                  {note.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="text-[9px] font-headline text-muted-foreground uppercase tracking-widest bg-muted px-1">
                      {tag}
                    </span>
                  ))}
                  {note.tags.length > 2 && (
                    <span className="text-[9px] font-headline text-muted-foreground uppercase px-1">
                      +{note.tags.length - 2}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
