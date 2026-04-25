import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/lib/api";

export function SettingsPage() {
  const queryClient = useQueryClient();
  const apiKeyQuery = useQuery({
    queryKey: ["apiKey"],
    queryFn: () => api.getApiKey().catch(() => ""),
  });

  const outputFolderQuery = useQuery({
    queryKey: ["outputFolder"],
    queryFn: () => api.getOutputFolder(),
  });

  const saveKeyMutation = useMutation({
    mutationFn: api.saveApiKey,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["apiKey"] });
    },
  });

  const testKeyMutation = useMutation({
    mutationFn: api.testApiKey,
  });

  const saveFolderMutation = useMutation({
    mutationFn: api.setOutputFolder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outputFolder"] });
    },
  });

  const apiKey = apiKeyQuery.data ?? "";
  const [inputKey, setInputKey] = useState("");
  const [inputFolder, setInputFolder] = useState("");

  useEffect(() => {
    if (apiKey) setInputKey(apiKey);
  }, [apiKey]);

  useEffect(() => {
    if (outputFolderQuery.data) setInputFolder(outputFolderQuery.data);
  }, [outputFolderQuery.data]);

  const handleTest = async () => {
    if (!inputKey) return;
    await saveKeyMutation.mutateAsync(inputKey);
    await testKeyMutation.mutateAsync();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h2 className="text-2xl font-bold">设置</h2>

      <Card>
        <CardHeader>
          <CardTitle>API Key</CardTitle>
          <CardDescription>
            火山引擎 Ark 平台的 API Key（UUID 格式）
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="输入 API Key..."
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
            />
            <Button
              onClick={() => saveKeyMutation.mutate(inputKey)}
              disabled={saveKeyMutation.isPending || !inputKey}
            >
              {saveKeyMutation.isPending ? "保存中..." : "保存"}
            </Button>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testKeyMutation.isPending || !inputKey}
            >
              {testKeyMutation.isPending ? "测试中..." : "测试连接"}
            </Button>
            {testKeyMutation.data && (
              <span className="text-sm text-green-600">连接成功</span>
            )}
            {testKeyMutation.error && (
              <span className="text-sm text-red-600">
                连接失败: {String(testKeyMutation.error)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>输出文件夹</CardTitle>
          <CardDescription>
            生成的图片和视频将保存到此文件夹
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="输出文件夹路径..."
              value={inputFolder}
              onChange={(e) => setInputFolder(e.target.value)}
            />
            <Button
              onClick={() => saveFolderMutation.mutate(inputFolder)}
              disabled={saveFolderMutation.isPending || !inputFolder}
            >
              {saveFolderMutation.isPending ? "保存中..." : "保存"}
            </Button>
          </div>
          {saveFolderMutation.isPending && (
            <span className="text-sm text-muted-foreground">保存中...</span>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>模型信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">文生图:</span>
            <code className="rounded bg-muted px-2 py-1 text-xs">
              doubao-seedream-5-0-260128
            </code>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">文生视频:</span>
            <code className="rounded bg-muted px-2 py-1 text-xs">
              doubao-seedance-2-0-260128
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
