import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "../App";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Music, Sparkles, Library, Loader2, Volume2, Pause } from "lucide-react";
import { toast } from "sonner";

const GENRES = [
  "Pop",
  "Hip-Hop",
  "R&B",
  "Gospel",
  "Country",
  "Afrobeat",
  "Rock",
  "Jazz",
  "Electronic"
];

const HomePage = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState("");
  const [genre, setGenre] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedSong, setGeneratedSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioRef, setAudioRef] = useState(null);

  const handleGenerate = async () => {
    if (!notes.trim()) {
      toast.error("Please enter your study notes");
      return;
    }
    if (!genre) {
      toast.error("Please select a genre");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/songs/generate`, {
        notes: notes.trim(),
        genre,
        title: title.trim() || null
      });

      setGeneratedSong(response.data);
      toast.success("Song generated successfully!");
    } catch (error) {
      console.error("Error generating song:", error);
      toast.error(error.response?.data?.detail || "Failed to generate song. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const toggleAudio = () => {
    if (isPlaying && audioRef) {
      audioRef.pause();
      setIsPlaying(false);
    } else if (generatedSong?.audio_base64) {
      if (audioRef && !audioRef.paused) {
        audioRef.play();
        setIsPlaying(true);
      } else {
        const audio = new Audio(`data:audio/mp3;base64,${generatedSong.audio_base64}`);
        audio.play();
        setIsPlaying(true);
        setAudioRef(audio);
        audio.onended = () => {
          setIsPlaying(false);
          setAudioRef(null);
        };
      }
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
            data-testid="library-button"
            variant="outline"
            onClick={() => navigate('/library')}
            className="gap-2"
          >
            <Library className="w-4 h-4" />
            My Library
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            AI-Powered Learning
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Transform Your Notes
            <br />
            <span className="bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">
              Into Memorable Songs
            </span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto" style={{ fontFamily: 'Inter, sans-serif' }}>
            Turn study materials into catchy tunes that stick in your memory. Choose your favorite genre and let AI create a personalized learning experience.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Form */}
          <Card data-testid="song-creation-card" className="shadow-xl">
            <CardHeader>
              <CardTitle style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Create Your Song</CardTitle>
              <CardDescription>Enter your study notes and select your preferred music style</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title" style={{ fontFamily: 'Inter, sans-serif' }}>Song Title (Optional)</Label>
                <Input
                  data-testid="song-title-input"
                  id="title"
                  placeholder="e.g., Biology Chapter 5 Anthem"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" style={{ fontFamily: 'Inter, sans-serif' }}>Study Notes *</Label>
                <Textarea
                  data-testid="notes-input"
                  id="notes"
                  placeholder="Enter your notes here... (e.g., The mitochondria is the powerhouse of the cell. It produces ATP through cellular respiration...)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={8}
                  disabled={loading}
                  className="resize-none"
                />
                <p className="text-xs text-gray-500">{notes.length} / 5000 characters</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="genre" style={{ fontFamily: 'Inter, sans-serif' }}>Genre *</Label>
                <Select value={genre} onValueChange={setGenre} disabled={loading}>
                  <SelectTrigger data-testid="genre-select" id="genre">
                    <SelectValue placeholder="Select a music genre" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENRES.map((g) => (
                      <SelectItem key={g} value={g} data-testid={`genre-option-${g.toLowerCase()}`}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                data-testid="generate-song-button"
                onClick={handleGenerate}
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white shadow-lg"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating Your Song...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Song
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Result Display */}
          <Card data-testid="song-result-card" className="shadow-xl">
            <CardHeader>
              <CardTitle style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Your Song</CardTitle>
              <CardDescription>Listen to your AI-generated learning song</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-4">
                  <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
                  <p className="text-gray-600" style={{ fontFamily: 'Inter, sans-serif' }}>Creating your masterpiece...</p>
                </div>
              ) : generatedSong ? (
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-indigo-50 to-pink-50 p-6 rounded-xl">
                    <h3 data-testid="song-title-display" className="text-xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{generatedSong.title}</h3>
                    <div className="flex gap-4 text-sm text-gray-600">
                      <span data-testid="song-genre-display" className="bg-white px-3 py-1 rounded-full">{generatedSong.genre}</span>
                      <span data-testid="song-duration-display" className="bg-white px-3 py-1 rounded-full">{formatDuration(generatedSong.duration)}</span>
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block" style={{ fontFamily: 'Inter, sans-serif' }}>Lyrics</Label>
                    <div data-testid="song-lyrics-display" className="bg-gray-50 p-4 rounded-lg max-h-64 overflow-y-auto whitespace-pre-wrap text-sm" style={{ fontFamily: 'Inter, sans-serif' }}>
                      {generatedSong.lyrics}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      data-testid="play-song-button"
                      onClick={toggleAudio}
                      className="flex-1 bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600"
                    >
                      {isPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Volume2 className="w-4 h-4 mr-2" />}
                      {isPlaying ? "Pause" : "Play Song"}
                    </Button>
                    <Button
                      data-testid="download-song-button"
                      variant="outline"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = `data:audio/mp3;base64,${generatedSong.audio_base64}`;
                        link.download = `${generatedSong.title}.mp3`;
                        link.click();
                        toast.success("Song downloaded!");
                      }}
                    >
                      Download MP3
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 space-y-4 text-center">
                  <div className="bg-gradient-to-br from-indigo-100 to-pink-100 p-6 rounded-full">
                    <Music className="w-12 h-12 text-indigo-500" />
                  </div>
                  <p className="text-gray-600" style={{ fontFamily: 'Inter, sans-serif' }}>Your song will appear here once generated</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Features Section */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center space-y-3">
            <div className="bg-indigo-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
              <Music className="w-8 h-8 text-indigo-600" />
            </div>
            <h3 className="font-bold text-lg" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Multiple Genres</h3>
            <p className="text-gray-600 text-sm" style={{ fontFamily: 'Inter, sans-serif' }}>Choose from Pop, Hip-Hop, R&B, Gospel, and more</p>
          </div>
          <div className="text-center space-y-3">
            <div className="bg-pink-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 text-pink-600" />
            </div>
            <h3 className="font-bold text-lg" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>AI-Powered</h3>
            <p className="text-gray-600 text-sm" style={{ fontFamily: 'Inter, sans-serif' }}>Advanced AI transforms notes into catchy lyrics</p>
          </div>
          <div className="text-center space-y-3">
            <div className="bg-indigo-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
              <Library className="w-8 h-8 text-indigo-600" />
            </div>
            <h3 className="font-bold text-lg" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Save & Replay</h3>
            <p className="text-gray-600 text-sm" style={{ fontFamily: 'Inter, sans-serif' }}>Access your songs anytime from your library</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;