import React from 'react';
import { View, Text, Image } from 'react-native';

export default function BookCover({ book, width = 80, height = 116, borderRadius = 10 }) {
  if (book.coverUrl) {
    return (
      <Image
        source={{ uri: book.coverUrl }}
        style={{ width, height, borderRadius, resizeMode: 'cover' }}
      />
    );
  }
  return (
    <View style={{
      width, height, borderRadius,
      backgroundColor: book.color ?? '#8A9A84',
      justifyContent: 'flex-end',
      padding: 8, overflow: 'hidden',
    }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, backgroundColor: 'rgba(0,0,0,0.15)' }} />
      <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600', lineHeight: 14 }} numberOfLines={3}>
        {book.title}
      </Text>
      {book.author ? (
        <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 9, marginTop: 2 }} numberOfLines={1}>
          {book.author}
        </Text>
      ) : null}
    </View>
  );
}