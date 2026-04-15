
"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Note } from '@/components/note-sidebar';
import { useFirestore } from '@/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { generateSummary } from '@/ai/flows/generate-summary-flow';
import { suggestTags } from '@/ai/flows/suggest-tags-flow';
import { Sparkles, Trash2, Tag, Loader2, X, Maximize2, Minimize2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface NoteEditorProps {
  note: Note;
  onDelete: (id: string) => void;
}

export function NoteEditor({ note, onDelete }: NoteEditorProps) {
  const firestore = useFirestore();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [summary, setSummary] = useState(note.summary || '');
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [newTag, setNewTag] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSuggestingTags, setIsSuggestingTags] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    setSummary(note.summary || '');
    setTags(note.tags || []);
    setAutoSaveStatus('idle');
  }, [note.id]);

  const handleUpdate = (updates: Partial<Note>) => {
    if (!firestore) return;
    setAutoSaveStatus('saving');
    const docRef = doc(firestore, 'notes', note.id);
    const data = {
      ...updates,
      updatedAt: serverTimestamp()
    };
    
    updateDoc(docRef, data)
      .then(() => {
        setAutoSaveStatus('saved');
      })
      .catch(async () => {
        setAutoSaveStatus('idle');
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const debouncedUpdate = (updates: Partial<Note>) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      handleUpdate(updates);
    }, 1000);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    debouncedUpdate({ title: val });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    debouncedUpdate({ content: val });
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      const updatedTags = [...new Set([...tags, newTag.trim().toLowerCase()])];
      setTags(updatedTags);
      handleUpdate({ tags: updatedTags });
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    const updatedTags = tags.filter(t => t !== tagToRemove);
    setTags(updatedTags);
    handleUpdate({ tags: updatedTags });
  };

  const handleSummarize = async () => {
    if (!content || content.length < 50) {
      toast({ title: "Note is too short to summarize." });
      return;
    }
    setIsSummarizing(true);
    try {
      const result = await generateSummary({ content });
      setSummary(result.summary);
      handleUpdate({ summary: result.summary });
    } catch (error) {
      toast({ title: "Failed to generate summary.", variant: "destructive" });
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSuggestTags = async () => {
    if (!content) return;
    setIsSuggestingTags(true);
    try {
      const suggested = await suggestTags({ content });
      const updatedTags = [...new Set([...tags, ...suggested])];
      setTags(updatedTags);
      handleUpdate({ tags: updatedTags });
      toast({ title: "AI suggested new tags based on your content." });
    } catch (error) {
      toast({ title: "Failed to suggest tags.", variant: "destructive" });
    } finally {
      setIsSuggestingTags(false);
    }
  };

  return (
    <div className={cn(
      "flex-1 flex flex-col bg-white transition-all duration-300",
      isFullScreen ? "fixed inset-0 z-50 p-8" : "h-screen p-10"
    )}>
      <div className="max-w-4xl w-full mx-auto flex flex-col h-full space-y-6">
        <header className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-4 flex-1 mr-4">
            <Input
              value={title}
              onChange={handleTitleChange}
              placeholder="Title"
              className="text-4xl font-headline font-bold border-none p-0 focus-visible:ring-0 placeholder:text-muted-foreground/30 h-auto bg-transparent"
            />
            {autoSaveStatus !== 'idle' && (
              <span className="text-[10px] uppercase font-headline text-muted-foreground animate-pulse">
                {autoSaveStatus === 'saving' ? 'Saving...' : 'Saved'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="h-8 w-8 hover:bg-accent"
              title="Full Screen Mode"
            >
              {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(note.id)}
              className="h-8 w-8 text-destructive hover:bg-destructive/10"
              title="Delete Note"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <Tag className="h-4 w-4 text-muted-foreground" />
            {tags.map(tag => (
              <Badge 
                key={tag} 
                variant="outline" 
                className="rounded-none border-foreground/20 font-headline uppercase text-[10px] tracking-wider px-2 py-0 h-6 flex items-center gap-1 group hover:border-foreground"
              >
                {tag}
                <button onClick={() => removeTag(tag)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
            <Input
              placeholder="+ Add tag..."
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleAddTag}
              className="w-24 h-6 p-0 border-none focus-visible:ring-0 text-xs font-headline"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-none font-headline text-[10px] uppercase h-7 tracking-widest gap-1 border-foreground/20"
              onClick={handleSummarize}
              disabled={isSummarizing}
            >
              {isSummarizing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              Summarize
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-none font-headline text-[10px] uppercase h-7 tracking-widest gap-1 border-foreground/20"
              onClick={handleSuggestTags}
              disabled={isSuggestingTags}
            >
              {isSuggestingTags ? <Loader2 className="h-3 w-3 animate-spin" /> : <Tag className="h-3 w-3" />}
              AI Tags
            </Button>
          </div>
        </div>

        {summary && (
          <div className="bg-accent/30 p-4 border-l-4 border-primary/50 relative group">
            <div className="text-[10px] font-headline uppercase tracking-widest text-muted-foreground mb-2">AI Summary</div>
            <p className="font-body text-sm italic text-foreground/80 leading-relaxed">
              {summary}
            </p>
            <button 
              onClick={() => { setSummary(''); handleUpdate({ summary: '' }); }}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>
        )}

        <Textarea
          value={content}
          onChange={handleContentChange}
          placeholder="Start writing..."
          className="flex-1 text-lg font-body leading-relaxed border-none focus-visible:ring-0 p-0 resize-none placeholder:text-muted-foreground/30 bg-transparent min-h-[500px]"
        />
      </div>
    </div>
  );
}
