import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGenerateImage } from "@/lib/hooks";
import { MediaWithMenu } from "@/components/media-context-menu";

const SIZES = [
  { label: "1920×1920", value: "1920x1920" },
  { label: "2K", value: "2K" },
  { label: "4K", value: "4K" },
] as const;

export function ImageGenerationPage() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("2K");
  const [lastResult, setLastResult] = useState<{
    urls: string[];
    prompt: string;
  } | null>(null);

  const generateMutation = useGenerateImage();

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    try {
      const task = await generateMutation.mutateAsync({
        prompt: prompt.trim(),
        size,
      });
      setLastResult({ urls: task.result_urls, prompt: task.prompt });
    } catch {
      // Error shown via mutation state
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">文生图</h2>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <Textarea
            placeholder="描述你想要生成的图片..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
          />
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {SIZES.map((s) => (
                <Button
                  key={s.value}
                  variant={size === s.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSize(s.value)}
                >
                  {s.label}
                </Button>
              ))}
            </div>
            <Button
              onClick={handleGenerate}
              disabled={!prompt.trim() || generateMutation.isPending}
              className="ml-auto"
            >
              {generateMutation.isPending ? "生成中..." : "生成图片"}
            </Button>
          </div>
          {generateMutation.error && (
            <p className="text-sm text-red-600">
              错误: {String(generateMutation.error)}
            </p>
          )}
        </CardContent>
      </Card>

      {generateMutation.isPending && (
        <div className="grid grid-cols-1 gap-4">
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {lastResult && lastResult.urls.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">生成结果</h3>
          <div className="grid grid-cols-1 gap-4">
            {lastResult.urls.map((url, i) => (
              <Card key={i}>
                <CardContent className="p-2">
                  <MediaWithMenu url={url} mediaType="image">
                    <img
                      src={url}
                      alt={lastResult.prompt}
                      className="w-full rounded-md"
                    />
                  </MediaWithMenu>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
