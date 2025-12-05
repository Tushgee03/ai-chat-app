"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";

interface Character {
  id: string;
  name: string;
  description: string;
  image: string;
  basePrompt: string;
  greetingText: string;
}

export default function AdminCharactersPage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  useEffect(() => {
    fetchCharacters();
  }, []);

  const fetchCharacters = async () => {
    try {
      const response = await fetch("/api/character");
      const data = await response.json();
      setCharacters(data);
    } catch (error) {
      console.error("Failed to fetch characters:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteCharacter = async (id: string) => {
    try {
      const response = await fetch(`/api/character/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchCharacters();
      } else {
        alert("Failed to delete character");
      }
    } catch (error) {
      console.error("Failed to delete character:", error);
      alert("Failed to delete character");
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Upload failed");
    }

    const data = await response.json();
    return data.url;
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);

    try {
      const formData = new FormData(event.currentTarget);
      const name = formData.get("name") as string;
      const description = formData.get("description") as string;
      const basePrompt = formData.get("basePrompt") as string;
      const greetingText = formData.get("greetingText") as string;
      const imageFile = formData.get("image") as File;

      if (!name || !description || !basePrompt || !greetingText || !imageFile) {
        alert("All fields are required");
        return;
      }

      // Upload image first
      const imageUrl = await uploadImage(imageFile);

      // Create character
      const response = await fetch("/api/character", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
          image: imageUrl,
          basePrompt,
          greetingText,
        }),
      });

      if (response.ok) {
        await fetchCharacters();
        setDialogOpen(false);
        (event.target as HTMLFormElement).reset();
      } else {
        alert("Failed to create character");
      }
    } catch (error) {
      console.error("Failed to create character:", error);
      alert("Failed to create character");
    } finally {
      setUploading(false);
    }
  };

  const onSubmitEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);

    try {
      const formData = new FormData(event.currentTarget);
      const name = formData.get("name") as string;
      const description = formData.get("description") as string;
      const basePrompt = formData.get("basePrompt") as string;
      const greetingText = formData.get("greetingText") as string;
      const imageFile = formData.get("image") as File;

      let imageUrl = editingCharacter!.image;

      if (imageFile && imageFile.size > 0) {
        // Upload new image
        imageUrl = await uploadImage(imageFile);
      }

      // Update character
      const response = await fetch(`/api/character/${editingCharacter!.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
          image: imageUrl,
          basePrompt,
          greetingText,
        }),
      });

      if (response.ok) {
        await fetchCharacters();
        setEditDialogOpen(false);
        setEditingCharacter(null);
      } else {
        alert("Failed to update character");
      }
    } catch (error) {
      console.error("Failed to update character:", error);
      alert("Failed to update character");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
              Admin - Characters
            </h1>
            <p className="text-gray-600 mt-2">Manage your AI characters and their personalities</p>
          </div>
          <div className="flex gap-3">
            <Link href="/">
              <Button variant="outline" className="bg-white/80 backdrop-blur-sm border-indigo-200 hover:bg-indigo-50 transition-all duration-200">
                ← Back
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="bg-white/80 backdrop-blur-sm border-indigo-200 hover:bg-indigo-50 transition-all duration-200">
                💬 Go to Chat
              </Button>
            </Link>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 transition-all duration-200 transform hover:scale-105 shadow-lg">
                  ✨ Create Character
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl bg-gradient-to-br from-white to-indigo-50/50 backdrop-blur-sm border-0 shadow-2xl">
                <DialogHeader className="text-center pb-6">
                  <div className="text-6xl mb-4">🎭</div>
                  <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                    Create New Character
                  </DialogTitle>
                  <DialogDescription className="text-gray-600 text-lg">
                    Bring a new AI personality to life
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={onSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-sm font-semibold text-gray-700">Character Name</Label>
                      <Input
                        id="name"
                        name="name"
                        required
                        className="rounded-xl border-2 border-gray-200 focus:border-indigo-400 transition-colors"
                        placeholder="e.g., Alice"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-sm font-semibold text-gray-700">Description</Label>
                      <Input
                        id="description"
                        name="description"
                        required
                        className="rounded-xl border-2 border-gray-200 focus:border-indigo-400 transition-colors"
                        placeholder="e.g., A curious scientist"
                      />
                    </div>
                  </div>
  
                  <div className="space-y-2">
                    <Label htmlFor="basePrompt" className="text-sm font-semibold text-gray-700">Base Prompt</Label>
                    <textarea
                      id="basePrompt"
                      name="basePrompt"
                      required
                      className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-indigo-400 transition-colors resize-none"
                      rows={4}
                      placeholder="Define the character's personality, background, and behavior..."
                    />
                  </div>
  
                  <div className="space-y-2">
                    <Label htmlFor="greetingText" className="text-sm font-semibold text-gray-700">Greeting Message</Label>
                    <textarea
                      id="greetingText"
                      name="greetingText"
                      required
                      className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-indigo-400 transition-colors resize-none"
                      rows={3}
                      placeholder="What does the character say when first meeting someone?"
                    />
                  </div>
  
                  <div className="space-y-2">
                    <Label htmlFor="image" className="text-sm font-semibold text-gray-700">Character Image</Label>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-indigo-400 transition-colors bg-gray-50/50">
                      <Input
                        id="image"
                        name="image"
                        type="file"
                        accept="image/*"
                        required
                        className="hidden"
                      />
                      <label htmlFor="image" className="cursor-pointer">
                        <div className="text-4xl mb-2">📸</div>
                        <p className="text-gray-600">Click to upload character image</p>
                        <p className="text-sm text-gray-500 mt-1">PNG, JPG up to 10MB</p>
                      </label>
                    </div>
                  </div>
  
                  <Button
                    type="submit"
                    disabled={uploading}
                    className="w-full bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 transition-all duration-200 transform hover:scale-105 shadow-lg py-3 text-lg"
                  >
                    {uploading ? (
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Creating Character...</span>
                      </div>
                    ) : (
                      '🚀 Create Character'
                    )}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
        </div>
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl bg-gradient-to-br from-white to-indigo-50/50 backdrop-blur-sm border-0 shadow-2xl">
            <DialogHeader className="text-center pb-6">
              <div className="text-6xl mb-4">✏️</div>
              <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                Edit Character
              </DialogTitle>
              <DialogDescription className="text-gray-600 text-lg">
                Modify the character's personality and appearance
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onSubmitEdit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className="text-sm font-semibold text-gray-700">Character Name</Label>
                  <Input
                    id="edit-name"
                    name="name"
                    defaultValue={editingCharacter?.name}
                    required
                    className="rounded-xl border-2 border-gray-200 focus:border-indigo-400 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-description" className="text-sm font-semibold text-gray-700">Description</Label>
                  <Input
                    id="edit-description"
                    name="description"
                    defaultValue={editingCharacter?.description}
                    required
                    className="rounded-xl border-2 border-gray-200 focus:border-indigo-400 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-basePrompt" className="text-sm font-semibold text-gray-700">Base Prompt</Label>
                <textarea
                  id="edit-basePrompt"
                  name="basePrompt"
                  defaultValue={editingCharacter?.basePrompt}
                  required
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-indigo-400 transition-colors resize-none"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-greetingText" className="text-sm font-semibold text-gray-700">Greeting Message</Label>
                <textarea
                  id="edit-greetingText"
                  name="greetingText"
                  defaultValue={editingCharacter?.greetingText}
                  required
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-indigo-400 transition-colors resize-none"
                  rows={3}
                />
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-semibold text-gray-700">Current Image</Label>
                <div className="flex justify-center">
                  {editingCharacter && (
                    <Image
                      src={editingCharacter.image}
                      alt={editingCharacter.name}
                      width={120}
                      height={120}
                      className="object-cover rounded-2xl ring-4 ring-indigo-200 shadow-lg"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-image" className="text-sm font-semibold text-gray-700">New Image (optional)</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-indigo-400 transition-colors bg-gray-50/50">
                  <Input
                    id="edit-image"
                    name="image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                  />
                  <label htmlFor="edit-image" className="cursor-pointer">
                    <div className="text-3xl mb-2">📸</div>
                    <p className="text-gray-600">Click to upload new image</p>
                    <p className="text-sm text-gray-500 mt-1">Leave empty to keep current image</p>
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={uploading}
                className="w-full bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 transition-all duration-200 transform hover:scale-105 shadow-lg py-3 text-lg"
              >
                {uploading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Updating Character...</span>
                  </div>
                ) : (
                  '💾 Save Changes'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters.map((character, index) => (
          <div
            key={character.id}
            className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-200/50 hover:shadow-xl transition-all duration-300 transform hover:scale-105 animate-in slide-in-from-bottom-4"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="relative">
                <Image
                  src={character.image}
                  alt={character.name}
                  width={80}
                  height={80}
                  className="object-cover rounded-full ring-4 ring-indigo-200 shadow-lg"
                />
                <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-md"></div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-gray-900">{character.name}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{character.description}</p>
              </div>

              <div className="flex gap-2 w-full">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingCharacter(character);
                    setEditDialogOpen(true);
                  }}
                  className="flex-1 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700 transition-colors"
                >
                  ✏️ Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this character?")) deleteCharacter(character.id);
                  }}
                  className="flex-1 bg-red-50 hover:bg-red-100 border-red-200 text-red-700 hover:text-red-800 transition-colors"
                >
                  🗑️ Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {characters.length === 0 && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🎭</div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No characters yet</h3>
          <p className="text-gray-600">Create your first AI character to get started!</p>
        </div>
      )}
      </div>
    </div>
  );
}
