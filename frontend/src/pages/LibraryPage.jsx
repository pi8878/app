import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "../App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Music, ArrowLeft, Trash2, Volume2, Download, Loader2, Pause } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const LibraryPage = () => {
  const navigate = useNavigate();
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingSongId, setPlayingSongId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [songToDelete, setSongToDelete] = useState(null);
  const [audioRef, setAudioRef] = useState(null);

  useEffect(() => {
    fetchSongs();
  }, []);

  const fetchSongs = async () => {
    try {
      const response = await axios.get(`${API}/songs`);
      setSongs(response.data);
    } catch (error) {
      console.error("Error fetching songs:", error);
      toast.error("Failed to load your library");
    } finally {
      setLoading(false);
    }
  };

  const toggleAudio = (song) => {
    if (playingSongId === song.id && audioRef) {
      // Pause current song
      audioRef.pause();
      setPlayingSongId(null);
      setAudioRef(null);
    } else {
      // Stop any currently playing audio
      if (audioRef) {
        audioRef.pause();
      }
      
      // Play new song
      if (song.audio_base64) {
        const audio = new Audio(`data:audio/mp3;base64,${song.audio_base64}`);
        audio.play();
        setPlayingSongId(song.id);
        setAudioRef(audio);
        audio.onended = () => {
          setPlayingSongId(null);
          setAudioRef(null);
        };
      }
    }
  };

  const handleDelete = async () => {
    if (!songToDelete) return;

    try {
      await axios.delete(`${API}/songs/${songToDelete.id}`);
      setSongs(songs.filter(s => s.id !== songToDelete.id));
      toast.success("Song deleted");
    } catch (error) {
      console.error("Error deleting song:", error);
      toast.error("Failed to delete song");
    } finally {
      setDeleteDialogOpen(false);
      setSongToDelete(null);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-pink-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-pink-500 p-2.5 rounded-xl shadow-lg">
              <Music className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              MemoryTunes
            </h1>
          </div>
          <Button
            data-testid="back-home-button"
            variant="outline"
            onClick={() => navigate('/')}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>My Library</h2>
          <p className="text-gray-600" style={{ fontFamily: 'Inter, sans-serif' }}>All your generated learning songs in one place</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
            <p className="text-gray-600" style={{ fontFamily: 'Inter, sans-serif' }}>Loading your library...</p>
          </div>
        ) : songs.length === 0 ? (
          <Card className="shadow-xl">
            <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="bg-gradient-to-br from-indigo-100 to-pink-100 p-6 rounded-full">
                <Music className="w-12 h-12 text-indigo-500" />
              </div>
              <p className="text-gray-600 text-center" style={{ fontFamily: 'Inter, sans-serif' }}>Your library is empty. Create your first song!</p>
              <Button
                data-testid="create-first-song-button"
                onClick={() => navigate('/')}
                className="bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600"
              >
                Create Song
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div data-testid="songs-library" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {songs.map((song) => (
              <Card key={song.id} data-testid={`song-card-${song.id}`} className="shadow-lg hover:shadow-xl transition-all">
                <CardHeader>
                  <CardTitle data-testid={`song-title-${song.id}`} className="text-lg" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{song.title}</CardTitle>
                  <CardDescription>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span data-testid={`song-genre-${song.id}`} className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-xs">{song.genre}</span>
                      <span data-testid={`song-duration-${song.id}`} className="bg-pink-100 text-pink-700 px-2 py-1 rounded-full text-xs">{formatDuration(song.duration)}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">{formatDate(song.created_at)}</p>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div data-testid={`song-lyrics-preview-${song.id}`} className="bg-gray-50 p-3 rounded-lg max-h-24 overflow-y-auto text-xs text-gray-700 whitespace-pre-wrap" style={{ fontFamily: 'Inter, sans-serif' }}>
                    {song.lyrics.substring(0, 150)}...
                  </div>
                  <div className="flex gap-2">
                    <Button
                      data-testid={`play-button-${song.id}`}
                      onClick={() => toggleAudio(song)}
                      size="sm"
                      className="flex-1 bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600"
                    >
                      {playingSongId === song.id ? <Pause className="w-4 h-4 mr-1" /> : <Volume2 className="w-4 h-4 mr-1" />}
                      {playingSongId === song.id ? "Pause" : "Play"}
                    </Button>
                    <Button
                      data-testid={`download-button-${song.id}`}
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = `data:audio/mp3;base64,${song.audio_base64}`;
                        link.download = `${song.title}.mp3`;
                        link.click();
                        toast.success("Song downloaded!");
                      }}
                      size="sm"
                      variant="outline"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      data-testid={`delete-button-${song.id}`}
                      onClick={() => {
                        setSongToDelete(song);
                        setDeleteDialogOpen(true);
                      }}
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Song?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{songToDelete?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-button">Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid="confirm-delete-button" onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LibraryPage;